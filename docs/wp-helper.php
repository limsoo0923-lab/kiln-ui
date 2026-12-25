<?php
/** Copy alongside the plugin entry point and change this namespace for each plugin. */
namespace KilnUIExample;

defined( 'ABSPATH' ) || exit;

final class Kiln_UI_Helper {
	public const VERSION = '2.1.0';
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
			if ( is_file( $directory . 'icons/kiln-brands.svg' ) ) {
				$files[] = 'icons/kiln-brands.svg';
			}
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
	 * 输出可选平台品牌单色 SVG 图标引用（对应 icons/kiln-brands.svg）。
	 *
	 * @param string $symbol   icons/kiln-brands.svg 中的品牌 id，如 'openai', 'claude', 'gemini'.
	 * @param string $base_url 指向插件内 dist 目录的 URL。
	 * @param string $class    附加样式类，如 'kiln-icon--sm'.
	 */
	public static function brand_icon( string $symbol, string $base_url, string $class = '' ): string {
		$href = esc_url( trailingslashit( $base_url ) . 'icons/kiln-brands.svg#' . sanitize_key( $symbol ) );
		$cls  = trim( 'kiln-icon kiln-icon--brand ' . $class );
		return sprintf(
			'<svg class="%s" aria-hidden="true" focusable="false"><use href="%s"></use></svg>',
			esc_attr( $cls ),
			$href
		);
	}

	/**
	 * 清洗空格分隔的 CSS 类名列表，防止注入非法属性字符。
	 *
	 * @param string $classes 空格分隔的类名字符串。
	 */
	private static function sanitize_classes( string $classes ): string {
		$tokens = preg_split( '/\s+/', trim( $classes ) );
		if ( ! is_array( $tokens ) ) {
			return '';
		}
		$clean = [];
		foreach ( $tokens as $token ) {
			$sanitized = sanitize_html_class( $token );
			if ( '' !== $sanitized ) {
				$clean[] = $sanitized;
			}
		}
		return implode( ' ', $clean );
	}

	/**
	 * 页头右侧操作按钮区允许的安全 HTML 标签与属性白名单（支持 Kiln 按钮、链接、SVG 图标与 data-* 触发器）。
	 *
	 * @return array<string, array<string, bool>>
	 */
	private static function allowed_actions_html(): array {
		$common = [
			'class'            => true,
			'id'               => true,
			'title'            => true,
			'role'             => true,
			'tabindex'         => true,
			'hidden'           => true,
			'disabled'         => true,
			'data-*'           => true,
			'aria-label'       => true,
			'aria-labelledby'  => true,
			'aria-describedby' => true,
			'aria-expanded'    => true,
			'aria-controls'    => true,
			'aria-haspopup'    => true,
			'aria-hidden'      => true,
			'aria-current'     => true,
			'aria-live'        => true,
			'aria-pressed'     => true,
			'aria-disabled'    => true,
		];
		return [
			'a'      => $common + [
				'href'     => true,
				'target'   => true,
				'rel'      => true,
				'download' => true,
			],
			'button' => $common + [
				'type'  => true,
				'name'  => true,
				'value' => true,
				'form'  => true,
			],
			'span'   => $common,
			'div'    => $common,
			'svg'    => $common + [
				'viewbox'   => true,
				'width'     => true,
				'height'    => true,
				'focusable' => true,
				'xmlns'     => true,
			],
			'use'    => [
				'href'       => true,
				'xlink:href' => true,
			],
			'form'   => $common + [
				'method' => true,
				'action' => true,
			],
			'input'  => $common + [
				'type'    => true,
				'name'    => true,
				'value'   => true,
				'checked' => true,
			],
			'label'  => $common + [
				'for' => true,
			],
		];
	}

	/**
	 * 输出标准 WordPress 后台页面开始外壳（自动对齐 .wrap 与 .kiln-admin）。
	 *
	 * @param string $title        页面主标题。
	 * @param string $subtitle     可选副标题。
	 * @param string $shell_class  可选宽度修饰类：'' | 'kiln-shell--narrow' | 'kiln-shell--dashboard' | 'kiln-shell--wide'.
	 * @param string $root_class   可选插件自定义根类（如 'my-plugin-admin'，用于局部覆盖 --kiln-primary 等 Token）。
	 * @param string $actions_html 可选页头右侧操作按钮区 HTML（渲染为 .kiln-page-actions，自动经 wp_kses 过滤）。
	 */
	public static function open_page(
		string $title,
		string $subtitle = '',
		string $shell_class = '',
		string $root_class = '',
		string $actions_html = ''
	): void {
		$root  = trim( 'wrap kiln-admin ' . self::sanitize_classes( $root_class ) );
		$shell = trim( 'kiln-shell ' . self::sanitize_classes( $shell_class ) );
		echo '<div class="' . esc_attr( $root ) . '"><div class="' . esc_attr( $shell ) . '">';
		echo '<header class="kiln-page-header"><div class="kiln-page-header__copy">';
		echo '<h1 class="kiln-title">' . esc_html( $title ) . '</h1>';
		if ( '' !== $subtitle ) {
			echo '<p class="kiln-subtitle">' . esc_html( $subtitle ) . '</p>';
		}
		echo '</div>';
		if ( '' !== trim( $actions_html ) ) {
			echo '<div class="kiln-page-actions">' . wp_kses( $actions_html, self::allowed_actions_html() ) . '</div>';
		}
		echo '</header>';
	}

	/**
	 * 关闭标准页面外壳。
	 */
	public static function close_page(): void {
		echo '</div></div>';
	}
}
