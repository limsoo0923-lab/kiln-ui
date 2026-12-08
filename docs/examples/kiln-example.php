<?php
/**
 * Plugin Name: Kiln UI 接入示例
 * Description: 在“设置 → Kiln UI 示例”验证组件资源和 WordPress 设置保存流程。使用方法见 docs/INTEGRATION.md。
 * Version: 1.3.0
 * Requires at least: 6.3
 * Requires PHP: 7.4
 * Text Domain: kiln-example
 */

namespace KilnUIExample;

defined( 'ABSPATH' ) || exit;

const VERSION = '1.3.0';
const OPTION = 'kiln_example_retention_days';

add_action( 'admin_menu', function () {
	$screen = add_options_page(
		__( '日志设置', 'kiln-example' ),
		__( 'Kiln UI 示例', 'kiln-example' ),
		'manage_options',
		'kiln-example',
		__NAMESPACE__ . '\\render_settings'
	);

	// 在菜单注册后取得真实的 hook suffix。其他后台页面不加载资源。
	add_action( 'admin_enqueue_scripts', function ( $hook ) use ( $screen ) {
		if ( $screen !== $hook ) {
			return;
		}
		$base = plugin_dir_url( __FILE__ ) . 'assets/kiln-ui/';
		wp_enqueue_style( 'kiln-example-ui', $base . 'css/kiln-ui.min.css', [], VERSION );
		wp_enqueue_script( 'kiln-example-ui', $base . 'js/kiln-ui.min.js', [], VERSION, [
			'in_footer' => true,
			'strategy'  => 'defer',
		] );
	} );
} );

add_action( 'admin_init', function () {
	register_setting( 'kiln_example_settings', OPTION, [
		'type'              => 'integer',
		'default'           => 30,
		'sanitize_callback' => function ( $value ) {
			if ( is_scalar( $value ) && in_array( (string) $value, [ '7', '30', '90' ], true ) ) {
				return (int) $value;
			}
			add_settings_error( OPTION, 'invalid_days', __( '请选择有效的保留期限。', 'kiln-example' ) );
			return (int) get_option( OPTION, 30 );
		},
	] );
} );

function render_settings(): void {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( '你没有访问权限。', 'kiln-example' ) );
	}
	$days   = (int) get_option( OPTION, 30 );
	$sprite = plugin_dir_url( __FILE__ ) . 'assets/kiln-ui/icons/kiln-ui.svg';
	?>
	<div class="wrap kiln-admin kiln-example">
		<div class="kiln-shell kiln-shell--narrow">
			<header class="kiln-page-header"><h1 class="kiln-title"><?php esc_html_e( '日志设置', 'kiln-example' ); ?></h1></header>
			<form class="kiln-card" method="post" action="<?php echo esc_url( admin_url( 'options.php' ) ); ?>">
				<?php settings_fields( 'kiln_example_settings' ); ?>
				<div class="kiln-card__body">
					<label class="kiln-field">
						<span class="kiln-label"><?php esc_html_e( '日志保留期限', 'kiln-example' ); ?></span>
						<select class="kiln-select" name="<?php echo esc_attr( OPTION ); ?>" data-kiln-listbox>
							<?php foreach ( [ 7, 30, 90 ] as $choice ) : ?>
								<option value="<?php echo esc_attr( (string) $choice ); ?>" <?php selected( $days, $choice ); ?>>
									<?php echo esc_html( sprintf( __( '%d 天', 'kiln-example' ), $choice ) ); ?>
								</option>
							<?php endforeach; ?>
						</select>
					</label>
				</div>
				<footer class="kiln-card__foot">
					<button class="kiln-btn kiln-btn--primary" type="submit">
						<svg class="kiln-icon" aria-hidden="true"><use href="<?php echo esc_url( $sprite . '#check' ); ?>"></use></svg>
						<?php esc_html_e( '保存更改', 'kiln-example' ); ?>
					</button>
				</footer>
			</form>
		</div>
	</div>
	<?php
}
