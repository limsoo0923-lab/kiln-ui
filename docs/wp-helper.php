<?php
/**
 * Kiln UI — WordPress 插件轻量接入助手示例
 *
 * 用法：将 dist/ 拷贝至插件目录 assets/kiln-ui/，把本文件纳入插件并按需改写命名空间/前缀。
 */

defined( 'ABSPATH' ) || exit;

final class Kiln_UI_Helper {
	public const VERSION = '1.3.0';

	/**
	 * 注册并加载 Kiln UI 资源。建议在 admin_enqueue_scripts 中仅针对自家插件页面调用。
	 *
	 * @param string $base_url 指向插件内 dist 目录的 URL（末尾带 /），例如 plugin_dir_url( __FILE__ ) . 'assets/kiln-ui/'.
	 */
	public static function enqueue( string $base_url ): void {
		$base_url = trailingslashit( $base_url );
		$suffix   = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';

		wp_enqueue_style(
			'kiln-ui',
			$base_url . "css/kiln-ui{$suffix}.css",
			[],
			self::VERSION
		);

		wp_enqueue_script(
			'kiln-ui',
			$base_url . "js/kiln-ui{$suffix}.js",
			[],
			self::VERSION,
			[
				'strategy'  => 'defer',
				'in_footer' => true,
			]
		);

		// 显式注入 SVG 雪碧图地址，避免某些 CDN / 资源合并插件改写 script src 导致相对路径失效。
		$config = wp_json_encode( [ 'spriteUrl' => $base_url . 'icons/kiln-ui.svg' ] );
		wp_add_inline_script(
			'kiln-ui',
			"window.KilnUI && window.KilnUI.configure({$config});",
			'after'
		);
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
