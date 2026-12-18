<?php
/** Copy alongside the plugin entry point and change this namespace for each plugin. */
namespace KilnUIExample;

defined( 'ABSPATH' ) || exit;

final class Kiln_UI_Helper {
	public const VERSION = '2.0.0-dev.4';
	public const CORE    = 'kiln-ui-core';
	private static $ready = false;

	public static function ready(): bool {
		return self::$ready;
	}

	/** Call during admin_enqueue_scripts, only on an opted-in screen. */
	public static function enqueue( string $base_url, string $directory ): void {
		$base_url = trailingslashit( $base_url );
		$directory = trailingslashit( $directory );
		// Wait until ordinary plugin queues are known, before WP prints styles.
		add_action( 'admin_print_styles', static function () use ( $base_url, $directory ) {
			$manifest = wp_json_file_decode( $directory . 'manifest.json', [ 'associative' => true ] );
			$suffix   = defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ? '' : '.min';
			$build    = $manifest['buildId'] ?? '';
			if ( self::VERSION !== ( $manifest['version'] ?? '' ) || ! preg_match( '/^[a-f0-9]{64}$/', $build ) ) {
				return;
			}
			$files = [ 'icons/kiln-ui.svg' ];
			foreach ( [ 'css', 'js' ] as $ext ) {
				foreach ( [ 'kiln-ui', 'kiln-ui-wp' ] as $name ) {
					$files[] = "$ext/$name$suffix.$ext";
				}
			}
			foreach ( $files as $file ) {
				if ( ! is_readable( $directory . $file ) ||
					( $manifest['assets'][ $file ] ?? '' ) !== hash_file( 'sha256', $directory . $file ) ) {
					return;
				}
			}

			// Shared handles are reusable only for this verified build and compression mode.
			$key = $build . $suffix;
			foreach ( [ wp_styles(), wp_scripts() ] as $registry ) {
				foreach ( $registry->queue as $handle ) {
					$src = $registry->registered[ $handle ]->src ?? '';
					if ( preg_match( '~/kiln-ui(?:-wp)?(?:\.min)?\.(css|js)(?:[?#]|$)~', $src )
						&& ! in_array( $handle, [ self::CORE, 'kiln-ui-wp' ], true ) ) {
						return;
					}
				}
				foreach ( [ self::CORE, 'kiln-ui-wp' ] as $handle ) {
					if ( isset( $registry->registered[ $handle ] ) && $registry->registered[ $handle ]->ver !== $key ) {
						return;
					}
				}
			}
			$args = [ 'strategy' => 'defer', 'in_footer' => true ];
			wp_enqueue_style( self::CORE, $base_url . "css/kiln-ui$suffix.css", [], $key );
			wp_enqueue_style( 'kiln-ui-wp', $base_url . "css/kiln-ui-wp$suffix.css", [ self::CORE ], $key );
			wp_enqueue_script( 'kiln-ui-wp', $base_url . "js/kiln-ui-wp$suffix.js", [], $key, $args );
			wp_enqueue_script( self::CORE, $base_url . "js/kiln-ui$suffix.js", [ 'kiln-ui-wp' ], $key, $args );
			self::$ready = true;
		}, 1 );
	}

	/**
	 * 输出标准 SVG 图标引用。
	 *
	 * @param string $symbol   icons/kiln-ui.svg 中的 symbol id，如 'plus', 'settings', 'check'.
	 * @param string $base_url 指向插件内 dist 目录的 URL。
	 * @param string $class    附加样式类，如 'kiln-icon--sm'.
	 */
	public static function icon( string $symbol, string $base_url, string $class = '' ): string {
		$href  = esc_url( trailingslashit( $base_url ) . 'icons/kiln-ui.svg#' . sanitize_key( $symbol ) );
		$cls   = trim( 'kiln-icon ' . $class );
		return sprintf(
			'<svg class="%s" aria-hidden="true" focusable="false"><use href="%s"></use></svg>',
			esc_attr( $cls ),
			$href
		);
	}

	/**
	 * 输出标准 WordPress 后台页面开始外壳（自动对齐 .wrap 与 .kiln-admin）。
	 *
	 * @param string $title       页面主标题。
	 * @param string $subtitle    可选副标题。
	 * @param string $shell_class 可选宽度修饰类：'' | 'kiln-shell--narrow' | 'kiln-shell--wide'.
	 */
	public static function open_page( string $title, string $subtitle = '', string $shell_class = '' ): void {
		$shell = trim( 'kiln-shell ' . $shell_class );
		echo '<div class="wrap kiln-admin"><div class="' . esc_attr( $shell ) . '">';
		echo '<header class="kiln-page-header"><div class="kiln-page-header__copy">';
		echo '<h1 class="kiln-title">' . esc_html( $title ) . '</h1>';
		if ( '' !== $subtitle ) {
			echo '<p class="kiln-subtitle">' . esc_html( $subtitle ) . '</p>';
		}
		echo '</div></header>';
	}

	/**
	 * 关闭标准页面外壳。
	 */
	public static function close_page(): void {
		echo '</div></div>';
	}
}
