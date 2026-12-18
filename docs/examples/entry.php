<?php
/** Standalone entry screens. This demo does not create an authenticated session. */
namespace KilnUIExample;

const ENTRY_TITLES = [
	'login' => '登录工作台', 403 => '没有访问权限', 404 => '找不到页面', 503 => '服务暂时不可用',
];

function render_entry( string $page, bool $failed ): void {
	$messages = [
		'login' => '使用演示账号体验登录流程，不会建立真实会话。',
		403 => '当前账号无法访问此页面。请联系管理员确认权限，或返回订单列表。',
		404 => '链接可能有误，或页面已被移走。请从订单列表重新查找。',
		503 => '暂时无法加载订单概览。请稍后重试，或先查看订单列表。',
	];
	?>
	<main class="kiln-entry kiln-stack">
		<div class="kiln-app__brand"><span class="kiln-app__mark" aria-hidden="true">K</span>Kiln 工作台</div>
		<section class="kiln-card">
			<div class="kiln-card__body kiln-stack">
				<div>
					<?php if ( 'login' !== $page ) : ?><p class="kiln-kicker"><?php echo html( $page ); ?></p><?php endif; ?>
					<h1 class="kiln-title"><?php echo html( ENTRY_TITLES[ $page ] ); ?></h1>
					<p class="kiln-subtitle"><?php echo html( $messages[ $page ] ); ?></p>
				</div>
				<?php if ( 'login' === $page ) : ?>
					<form method="post" action="/login" class="kiln-stack" autocomplete="off">
						<div class="kiln-field">
							<label class="kiln-label" for="account">演示账号</label>
							<input class="kiln-input" id="account" value="林溪" readonly>
						</div>
						<div class="kiln-field">
							<label class="kiln-label" for="code">演示验证码</label>
							<input class="kiln-input" id="code" name="code" inputmode="numeric" maxlength="4" required aria-describedby="code-hint" <?php echo $failed ? 'aria-invalid="true" autofocus' : ''; ?>>
							<?php if ( $failed ) : ?>
								<span id="code-hint" role="alert" class="kiln-error">验证码不正确，请输入 2468。</span>
							<?php else : ?>
								<span id="code-hint" class="kiln-hint">请输入演示码 2468。</span>
							<?php endif; ?>
						</div>
						<button type="submit" class="kiln-btn kiln-btn--primary">登录</button>
					</form>
				<?php elseif ( '503' === $page ) : ?>
					<a class="kiln-btn kiln-btn--primary" href="/overview">重新加载概览</a>
				<?php endif; ?>
				<a class="kiln-btn kiln-btn--secondary" href="/">返回订单列表</a>
			</div>
		</section>
	</main>
	<?php
}
