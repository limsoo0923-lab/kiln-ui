<?php
/**
 * Plugin Name: Kiln UI 接入示例
 * Description: 在“工具 → Kiln 订单”和“设置 → Kiln UI 示例”验证订单列表和设置保存。使用方法见 docs/INTEGRATION.md。
 * Version: 2.0.0-dev.4
 * Requires at least: 6.3
 * Requires PHP: 7.4
 * Text Domain: kiln-example
 */

namespace KilnUIExample;

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/wp-helper.php';
require_once __DIR__ . '/log-settings.php';
require_once __DIR__ . '/orders.php';

const VERSION = '2.0.0-dev.4';
const OPTION  = 'kiln_example_logs';

add_action( 'admin_menu', function () {
	$overview = add_management_page( '订单概览', 'Kiln 概览', 'manage_options', 'kiln-overview', __NAMESPACE__ . '\orders_page' );
	$orders = add_management_page( '订单管理', 'Kiln 订单', 'manage_options', 'kiln-orders', __NAMESPACE__ . '\orders_page' );
	$screen = add_options_page( '日志设置', 'Kiln UI 示例', 'manage_options', 'kiln-example', __NAMESPACE__ . '\render_settings' );
	add_action( 'admin_enqueue_scripts', function ( $hook ) use ( $screen, $orders, $overview ) {
		if ( $screen !== $hook && $orders !== $hook && $overview !== $hook ) {
			return;
		}
		$base = plugin_dir_url( __FILE__ );
		Kiln_UI_Helper::enqueue( $base . 'assets/kiln-ui/', __DIR__ . '/assets/kiln-ui/' );
		if ( $orders === $hook || $overview === $hook ) {
			wp_enqueue_script( 'kiln-example-orders', $base . 'orders.js', [ Kiln_UI_Helper::CORE ], VERSION, [
				'in_footer' => true, 'strategy' => 'defer',
			] );
			return;
		}
		wp_enqueue_script( 'kiln-example-logs', $base . 'log-settings.js', [ Kiln_UI_Helper::CORE ], VERSION, [
			'in_footer' => true,
			'strategy'  => 'defer',
		] );
	} );
} );

add_action( 'admin_init', function () {
	register_setting( 'kiln_example_settings', OPTION, [
		'type' => 'array', 'default' => INITIAL,
		'sanitize_callback' => static function ( $value ) {
			return valid_logs( $value ) ? $value : get_option( OPTION );
		},
	] );
} );

function require_manager(): void {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( '你没有访问权限。', '', [ 'response' => 403 ] );
	}
}

// Use a native POST and a user-scoped, single-use result after redirect.
add_action( 'admin_post_kiln_save_logs', function () {
	require_manager();
	if ( 'POST' !== $_SERVER['REQUEST_METHOD'] ) {
		wp_die( '请提交设置表单。', '', [ 'response' => 405 ] );
	}
	check_admin_referer( 'kiln_save_logs' );
	$post   = wp_unslash( $_POST );
	$long   = isset( $post['extended'] );
	$values = parse_logs( $post, get_option( OPTION ) );
	if ( null !== $values ) {
		update_option( OPTION, $values );
	}
	$saved  = get_option( OPTION );
	$result = [ 'saved' => $saved ];
	if ( null === $values || $saved !== $values ) {
		$result['error'] = '设置未保存，请重试。';
		if ( null === $values ) {
			[ $result['field'], $result['error'] ] = policy_error( $post );
		}
		$result['draft'] = [
			'logging' => isset( $post['logging'] ) ? '1' === $post['logging'] : false,
			'days' => in_array( $post['days'] ?? null, [ '7', '30', '90' ], true ) ? (int) $post['days'] : $saved['days'],
		];
		if ( $long ) {
			$saved += LOG_POLICY;
			$result['draft']['level'] = is_string( $post['level'] ?? null ) && isset( LEVELS[ $post['level'] ] ) ? $post['level'] : $saved['level'];
			$result['draft']['mask'] = '1' === ( $post['mask'] ?? '' );
			foreach ( [ 'limit', 'threshold' ] as $name ) {
				$result['draft'][ $name ] = is_string( $post[ $name ] ?? null ) ? $post[ $name ] : '';
			}
		}
	}
	$id = wp_generate_uuid4();
	set_transient( 'kiln_logs_' . get_current_user_id() . '_' . $id, $result, MINUTE_IN_SECONDS );
	wp_safe_redirect( add_query_arg( 'result', $id, admin_url( 'options-general.php?page=kiln-example' . ( $long ? '&extended=1' : '' ) ) ), 303 );
	exit;
} );

function pilot_enabled(): bool {
	return '1' === ( $_GET['kiln_lab'] ?? '' ) && is_file( __DIR__ . '/order-pilot.php' );
}

add_action( 'wp_ajax_kiln_orders', function () {
	require_manager();
	if ( ! wp_verify_nonce( $_SERVER['HTTP_X_KILN_NONCE'] ?? '', 'kiln_orders' ) ) {
		wp_send_json( [ 'error' => '登录已过期。' ], 403 );
	}
	$req = json_decode( file_get_contents( 'php://input' ), true );
	if ( 'POST' !== $_SERVER['REQUEST_METHOD'] || ! is_array( $req ) ) {
		wp_send_json( [ 'error' => '无效请求。' ], 400 );
	}
	$pilot = pilot_enabled();
	if ( $pilot ) {
		require_once __DIR__ . '/order-pilot.php';
	}
	$uid = get_current_user_id();
	$key = $pilot ? '_kiln_pilot_v1' : '_kiln_orders_v1';
	$old = get_user_meta( $uid, $key, true );
	$data = is_array( $old ) ? $old : order_seed( $pilot );
	$result = order_action( $data, $req );
	if ( $data !== $old ) {
		$ok = $old ? update_user_meta( $uid, $key, wp_slash( $data ), $old )
			: add_user_meta( $uid, $key, wp_slash( $data ), true );
		if ( ! $ok ) {
			wp_send_json( [ 'error' => '数据已发生变化，请刷新核对。' ] );
		}
	}
	wp_send_json( $result );
} );

function orders_page(): void {
	require_manager();
	if ( ! Kiln_UI_Helper::ready() ) {
		echo '<div class="notice notice-error"><p>订单页未加载，请核对 Kiln UI 构建清单与资源。</p></div>';
		return;
	}
	echo '<div class="wrap kiln-admin kiln-admin--fullbleed">';
	$pilot = pilot_enabled();
	$endpoint = add_query_arg( [ 'action' => 'kiln_orders', 'kiln_lab' => (int) $pilot ], admin_url( 'admin-ajax.php' ) );
	$sprite = plugin_dir_url( __FILE__ ) . 'assets/kiln-ui/icons/kiln-ui.svg';
	$nonce = wp_create_nonce( 'kiln_orders' );
	$suffix = $pilot ? '&kiln_lab=1' : '';
	if ( 'kiln-overview' === ( $_GET['page'] ?? '' ) ) {
		render_overview( $sprite, $endpoint, $nonce, admin_url( 'tools.php?page=kiln-orders' . $suffix ) );
	} else {
		render_orders( $sprite, $endpoint, $pilot, $nonce, admin_url( 'tools.php?page=kiln-overview' . $suffix ) );
	}
	echo '</div>';
}

function render_settings(): void {
	require_manager();
	if ( ! Kiln_UI_Helper::ready() ) {
		echo '<div class="notice notice-error"><p>日志设置未加载。请核对 Kiln UI 构建清单、文件完整性和同页插件资源冲突。</p></div>';
		return;
	}
	$saved  = get_option( OPTION );
	$result = [];
	$id     = isset( $_GET['result'] ) && is_string( $_GET['result'] ) ? wp_unslash( $_GET['result'] ) : '';
	if ( wp_is_uuid( $id ) ) {
		$key    = 'kiln_logs_' . get_current_user_id() . '_' . $id;
		$result = get_transient( $key ) ?: [];
		delete_transient( $key );
		if ( $result && $result['saved'] !== $saved ) {
			$result['error'] = '设置已发生变化，请核对当前值。';
		}
	}
	echo '<div class="wrap kiln-admin kiln-admin--fullbleed">';
	$long = '1' === ( $_GET['extended'] ?? '' );
	render_logs( $saved, admin_url( 'admin-post.php' ), static function () {
		wp_nonce_field( 'kiln_save_logs' );
		echo '<input type="hidden" name="action" value="kiln_save_logs">';
	}, $result, $long, admin_url( 'options-general.php?page=kiln-example' . ( $long ? '' : '&extended=1' ) ) );
	echo '</div>';
}
