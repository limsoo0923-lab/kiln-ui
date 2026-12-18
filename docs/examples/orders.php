<?php
/** Order workspace shared by all three hosts. */
namespace KilnUIExample;

function html( string $value ): string {
	return htmlspecialchars( $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8' );
}

function icon( string $sprite, string $name ): void {
	?>
	<svg class="kiln-icon" aria-hidden="true"><use href="<?php echo html( $sprite . '#' . $name ); ?>"></use></svg>
	<?php
}

function info_drawer( string $id, string $title, array $items, string $sprite ): void {
	?>
	<div class="kiln-drawer kiln-drawer--sm" id="<?php echo html( $id ); ?>" data-kiln-drawer aria-hidden="true" inert>
		<div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="<?php echo html( $id ); ?>-title">
			<header class="kiln-drawer__head">
				<h2 class="kiln-drawer__title" id="<?php echo html( $id ); ?>-title"><?php echo html( $title ); ?></h2>
				<button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="关闭"><?php icon( $sprite, 'x' ); ?></button>
			</header>
			<div class="kiln-drawer__body">
				<dl class="kiln-kv">
					<?php foreach ( $items as $key => $value ) : ?>
						<div class="kiln-kv__row"><dt><?php echo html( $key ); ?></dt><dd><?php echo html( $value ); ?></dd></div>
					<?php endforeach; ?>
				</dl>
			</div>
		</div>
	</div>
	<?php
}

require_once __DIR__ . '/order-service.php';

function render_orders( string $sprite, string $endpoint, bool $pilot, string $nonce = '', string $overview = '' ): void {
	if ( isset( $_GET['kiln_edit'] ) ) {
		$id = is_string( $_GET['kiln_edit'] ) && preg_match( '/^[A-Z][0-9]{2,3}$/D', $_GET['kiln_edit'] ) ? $_GET['kiln_edit'] : '';
		render_workspace( $sprite, $endpoint, $nonce, $id );
		return;
	}
	?>
	<div class="kiln-shell" data-orders="<?php echo html( $endpoint ); ?>" data-nonce="<?php echo html( $nonce ); ?>">
		<header class="kiln-page-header">
			<div class="kiln-page-header__copy">
				<h1 class="kiln-title" id="kiln-main" tabindex="-1">订单管理</h1>
				<p class="kiln-subtitle"><?php echo $pilot ? '隔离验收' : '演示数据'; ?> · 修改保留至重置。已归档订单仅可查看。</p>
			</div>
			<div class="kiln-page-actions">
				<?php if ( $overview && 'overview' === ( $_GET['kiln_origin'] ?? '' ) ) : ?>
					<a class="kiln-btn kiln-btn--ghost" href="<?php echo html( $overview ); ?>">返回概览</a>
				<?php endif; ?>
				<button type="button" class="kiln-btn kiln-btn--secondary" data-refresh><?php icon( $sprite, 'refresh-cw' ); ?>刷新</button>
			</div>
		</header>
		<div class="kiln-stack">
			<div class="kiln-notice kiln-notice--danger" data-list-error tabindex="-1" role="alert" hidden>
				<div class="kiln-notice__content"><p data-error-text></p>
					<button type="button" class="kiln-btn kiln-btn--link" data-reload>重试读取</button>
				</div>
			</div>
			<div class="kiln-notice" data-task tabindex="-1" role="status" hidden>
				<div class="kiln-notice__content">
					<p class="kiln-notice__title" data-task-title></p><p data-task-result></p>
					<button type="button" class="kiln-btn kiln-btn--link" data-retry>仅重试失败项</button>
				</div>
			</div>
			<div class="kiln-skeleton kiln-skeleton--block" data-loading role="status" aria-label="正在读取订单"></div>
			<section class="kiln-card" data-kiln-table="adaptive" data-kiln-table-select aria-label="订单列表" hidden>
				<form data-query role="search">
					<div class="kiln-filter-bar">
						<div class="kiln-filter-bar__controls">
							<div class="kiln-search">
								<svg class="kiln-icon kiln-icon--sm kiln-search__icon" aria-hidden="true"><use href="<?php echo html( $sprite ); ?>#search"></use></svg>
								<input class="kiln-input" type="search" name="q" aria-label="搜索订单" placeholder="搜索订单号或商品">
							</div>
							<select class="kiln-select" name="status" data-kiln-listbox aria-label="订单状态">
								<option value="">全部状态</option><option value="已付款">已付款</option><option value="待处理">待处理</option><option value="已归档">已归档</option>
							</select>
							<select class="kiln-select" name="sort" data-kiln-listbox aria-label="排序方式">
								<option value="asc">编号升序</option><option value="desc">编号降序</option>
							</select>
							<button type="button" class="kiln-btn kiln-btn--secondary" data-date-toggle aria-controls="order-dates" aria-expanded="false"><?php icon( $sprite, 'calendar' ); ?><span>日期</span></button>
							<button class="kiln-btn kiln-btn--primary" type="submit">查询</button>
							<button class="kiln-btn kiln-btn--ghost" type="button" data-clear>重置</button>
						</div>
					</div>
					<div class="kiln-filter-bar" id="order-dates" hidden>
						<div class="kiln-filter-bar__controls">
							<label class="kiln-field"><span class="kiln-label">起始日</span><input class="kiln-input" type="date" name="from"></label>
							<label class="kiln-field"><span class="kiln-label">结束日</span><input class="kiln-input" type="date" name="to" aria-describedby="date-error"></label>
							<button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-days="7">最近 7 天</button>
							<button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-days="30">最近 30 天</button>
							<span class="kiln-text-danger" id="date-error" role="alert"></span>
						</div>
					</div>
				</form>
				<div class="kiln-bulk-bar" data-kiln-bulk-bar hidden>
					<span>本页已选 <strong data-kiln-bulk-count>0</strong> 笔</span>
					<div class="kiln-cluster">
						<button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-bulk-clear>取消</button>
						<button type="button" class="kiln-btn kiln-btn--primary kiln-btn--sm" data-archive>归档</button>
					</div>
				</div>
				<div class="kiln-table-wrap" role="region" aria-label="订单明细">
					<table class="kiln-table" role="table">
						<thead role="rowgroup"><tr role="row">
							<th scope="col" class="is-check" data-master><label><input type="checkbox" class="kiln-checkbox" data-kiln-select-all aria-label="全选本页可归档订单"><span class="kiln-table__select-label">全选本页</span></label></th>
							<th scope="col">订单 / 商品</th><th scope="col">状态</th><th scope="col">金额</th>
							<th scope="col" data-priority="2">客户</th><th scope="col" data-priority="2">下单日期</th><th scope="col" data-priority="3">备注</th>
						</tr></thead>
						<tbody role="rowgroup" data-rows></tbody>
					</table>
				</div>
				<template id="order-row">
					<tr role="row">
						<td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check></td>
						<th scope="row" class="kiln-table__primary">
							<button type="button" class="kiln-btn kiln-btn--link kiln-num" data-detail></button>
							<span class="kiln-table__cell-sub" data-title></span><span class="kiln-table__summary"></span>
						</th>
						<td class="kiln-table__status"><span class="kiln-status"></span></td>
						<td class="kiln-table__value"></td><td data-priority="2" data-buyer></td><td data-priority="2" class="kiln-num" data-date></td>
						<td data-priority="3"><span class="kiln-table__cell-sub kiln-truncate" data-note></span></td>
					</tr>
				</template>
				<div class="kiln-empty" data-empty role="status" hidden></div>
				<div class="kiln-table-foot">
					<span data-range role="status"></span>
					<nav class="kiln-pagination" aria-label="订单分页">
						<button type="button" class="kiln-pagination__page" aria-label="上一页" data-prev><?php icon( $sprite, 'chevron-left' ); ?></button>
						<span class="kiln-num" data-page></span>
						<button type="button" class="kiln-pagination__page" aria-label="下一页" data-next><?php icon( $sprite, 'chevron-right' ); ?></button>
					</nav>
				</div>
			</section>
			<div class="kiln-cluster kiln-cluster--between">
				<button type="button" class="kiln-btn kiln-btn--link" data-report hidden>本页金额对比</button>
				<button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-modal-open="order-lab">演示与复位</button>
			</div>
		</div>
		<div class="kiln-modal" id="order-lab" data-kiln-modal aria-hidden="true" inert>
			<div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="lab-title">
				<header class="kiln-modal__head"><h2 class="kiln-modal__title" id="lab-title">演示与复位</h2>
					<button class="kiln-modal__close" type="button" data-kiln-modal-close aria-label="关闭"><?php icon( $sprite, 'x' ); ?></button>
				</header>
				<div class="kiln-modal__body kiln-stack">
					<p>复位将清除当前演示集的备注修改和归档记录。<?php echo $nonce ? '数据按当前测试账号保存。' : '本机 Web 示例的两个入口共享数据。'; ?></p>
					<div class="kiln-field"><label class="kiln-label" for="order-scenario">复位后演练</label>
						<select class="kiln-select" id="order-scenario" data-kiln-listbox>
							<?php foreach ( ORDER_SCENARIOS as $key => $label ) : ?>
								<option value="<?php echo html( $key ); ?>"><?php echo html( $label ); ?></option>
							<?php endforeach; ?>
						</select>
					</div>
					<p class="kiln-hint">选择部分失败时，勾选 <?php echo $pilot ? 'K03' : 'D103'; ?> 和另一笔订单一起归档。选择回执丢失时，可保存备注后重新打开核对。</p>
					<p role="alert" data-reset-error></p>
				</div>
				<footer class="kiln-modal__foot">
					<button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close>取消</button>
					<button type="button" class="kiln-btn kiln-btn--primary" data-reset>复位演示数据</button>
				</footer>
			</div>
		</div>
		<div class="kiln-modal kiln-modal--lg" id="order-report" data-kiln-modal aria-hidden="true" inert>
			<div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="report-title">
				<header class="kiln-modal__head"><h2 class="kiln-modal__title" id="report-title">本页金额对比</h2>
					<button type="button" class="kiln-modal__close" data-kiln-modal-close aria-label="关闭"><?php icon( $sprite, 'x' ); ?></button>
				</header>
				<div class="kiln-modal__body">
					<div data-kiln-table="compare">
						<div class="kiln-table-scroll-hint">左右滚动对比全部金额</div>
						<div class="kiln-table-wrap" role="region" aria-label="本页金额对比">
							<table class="kiln-table" data-density="compact">
								<thead><tr><th scope="col">订单号</th><th scope="col">商品原价</th><th scope="col">运费</th><th scope="col">优惠</th><th scope="col">应付金额</th><th scope="col">已收金额</th><th scope="col">待收金额</th></tr></thead>
								<tbody></tbody>
							</table>
						</div>
					</div>
				</div>
			</div>
		</div>
		<div class="kiln-drawer" id="order-editor" data-kiln-drawer aria-hidden="true" inert>
			<div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="order-title">
				<header class="kiln-drawer__head"><h2 class="kiln-drawer__title" id="order-title">订单详情</h2>
					<button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="关闭"><?php icon( $sprite, 'x' ); ?></button>
				</header>
				<form data-kiln-unsaved-guard>
					<div class="kiln-drawer__body kiln-stack">
						<p role="status" data-detail-state></p>
						<button type="button" class="kiln-btn kiln-btn--secondary" data-read-again hidden>重试读取</button>
						<div data-detail-body class="kiln-stack" hidden>
							<?php order_summary(); ?>
							<a class="kiln-btn kiln-btn--secondary" data-open-workspace>打开独立编辑与预览</a>
							<?php order_note(); ?>
							<p role="status" tabindex="-1" data-save-state></p>
							<button type="button" class="kiln-btn kiln-btn--secondary" data-verify hidden>重新核对</button>
						</div>
					</div>
					<footer class="kiln-drawer__foot">
						<button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>取消</button>
						<button type="submit" class="kiln-btn kiln-btn--primary" hidden>保存备注</button>
					</footer>
				</form>
			</div>
		</div>
	</div>
	<?php
}

function order_summary(): void {
	?>
	<div data-kiln-table="adaptive">
		<table class="kiln-table" data-density="compact" role="table">
			<thead><tr><th scope="col">商品 / 客户</th><th scope="col">状态</th><th scope="col">金额</th></tr></thead>
			<tbody><tr><th scope="row" class="kiln-table__primary"><span data-product></span><span class="kiln-table__summary"></span></th>
				<td class="kiln-table__status"></td><td class="kiln-table__value"></td></tr></tbody>
		</table>
	</div>
	<div class="kiln-stack" data-dimensions hidden>
		<span data-dimension-label></span>
		<svg viewBox="0 0 300 120" width="100%" aria-hidden="true" fill="none" stroke="currentColor">
			<path d="M60 10H240V110H60Z M60 16H240 M150 16V110 M145 16V110 M137 55V70 M158 55V70 M178 60H215L209 54 M215 60L209 66"/>
		</svg>
	</div>
	<?php
}

function order_note(): void {
	?>
	<div class="kiln-field">
		<label class="kiln-label" for="order-note">订单备注</label>
		<textarea class="kiln-textarea" id="order-note" name="note" rows="7" maxlength="3000"></textarea>
	</div>
	<?php
}

function render_overview( string $sprite, string $endpoint, string $nonce, string $orders_url ): void {
	?>
	<div class="kiln-shell kiln-shell--dashboard kiln-stack" data-orders="<?php echo html( $endpoint ); ?>" data-nonce="<?php echo html( $nonce ); ?>" data-overview="<?php echo html( $orders_url ); ?>">
		<header class="kiln-page-header">
			<div class="kiln-page-header__copy">
				<h1 class="kiln-title" id="kiln-main" tabindex="-1">订单概览</h1>
				<p class="kiln-subtitle" data-scope>全部订单</p>
			</div>
			<button type="button" class="kiln-btn kiln-btn--secondary" data-refresh><?php icon( $sprite, 'refresh-cw' ); ?>刷新</button>
		</header>
		<div class="kiln-skeleton kiln-skeleton--block" data-loading role="status" aria-label="正在读取概览"></div>
		<div class="kiln-notice kiln-notice--danger" role="alert" data-overview-error hidden>
			<div class="kiln-notice__content"><p></p><button type="button" class="kiln-btn kiln-btn--link" data-reload>重试</button></div>
		</div>
		<div class="kiln-stack" data-summary hidden>
			<section class="kiln-card" aria-label="订单状态统计">
				<dl class="kiln-stat-grid kiln-stat-grid--grouped">
					<?php foreach ( [ '待处理' => 'clock', '已付款' => 'circle-check', '已归档' => 'inbox' ] as $status => $symbol ) : ?>
						<div class="kiln-stat">
							<dt class="kiln-stat__label"><svg class="kiln-stat__mark" width="68" height="68" aria-hidden="true"><use href="<?php echo html( $sprite . '#' . $symbol ); ?>"></use></svg><?php echo html( $status ); ?></dt>
							<dd class="kiln-stat__value"><a class="kiln-num" data-metric="<?php echo html( $status ); ?>"></a></dd>
						</div>
					<?php endforeach; ?>
				</dl>
			</section>
			<div class="kiln-split">
				<?php foreach ( [ 'recent' => '最近订单', 'pending' => '需要处理' ] as $group => $title ) : ?>
					<section class="kiln-card" data-feed="<?php echo $group; ?>">
						<header class="kiln-card__head">
							<h2 class="kiln-card__title"><?php echo $title; ?></h2>
							<?php if ( 'recent' === $group ) : ?><a class="kiln-btn kiln-btn--link" data-all>全部订单<?php icon( $sprite, 'chevron-right' ); ?></a><?php endif; ?>
						</header>
						<ul class="kiln-card-list"></ul>
						<div class="kiln-empty" hidden><?php echo 'recent' === $group ? '暂无订单' : '暂无待处理订单'; ?></div>
					</section>
				<?php endforeach; ?>
			</div>
		</div>
		<template data-feed-row>
			<li class="kiln-card-list__row">
				<div class="kiln-card-list__body kiln-multiline"><a></a><p class="kiln-hint"></p></div>
				<span class="kiln-num"></span>
			</li>
		</template>
	</div>
	<?php
}

function render_workspace( string $sprite, string $endpoint, string $nonce, string $id ): void {
	?>
	<div class="kiln-shell kiln-workbench" data-kiln-workbench data-orders="<?php echo html( $endpoint ); ?>" data-nonce="<?php echo html( $nonce ); ?>" data-edit-id="<?php echo html( $id ); ?>" id="order-editor">
		<form data-kiln-unsaved-guard class="kiln-stack">
			<header class="kiln-editor-bar">
				<div class="kiln-editor-bar__left">
					<a class="kiln-editor-bar__back" data-return aria-label="返回订单列表"><?php icon( $sprite, 'arrow-left' ); ?></a>
					<h1 class="kiln-editor-bar__title" id="kiln-main" tabindex="-1">订单 <?php echo html( $id ); ?></h1>
				</div>
				<div class="kiln-editor-bar__actions">
					<button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-preview-toggle data-preview-label="预览" data-edit-label="返回编辑" data-hide-label="收起预览" aria-controls="delivery-preview" hidden>
						<?php icon( $sprite, 'eye' ); ?><span data-kiln-preview-label>预览</span>
					</button>
					<button type="submit" class="kiln-btn kiln-btn--primary" hidden>保存更改</button>
				</div>
			</header>
			<p class="kiln-text-muted" role="status" data-detail-state></p>
			<button type="button" class="kiln-btn kiln-btn--secondary" data-read-again hidden>重试读取</button>
			<div data-detail-body hidden class="kiln-stack">
				<p role="status" tabindex="-1" data-save-state hidden></p>
				<button type="button" class="kiln-btn kiln-btn--secondary" data-verify hidden>重新核对</button>
				<div class="kiln-workbench__panes">
					<section data-kiln-edit class="kiln-stack" tabindex="-1" aria-label="订单内容">
						<div class="kiln-card" data-kiln-tabs>
							<div class="kiln-card__tabs" role="tablist" aria-label="编辑内容">
								<button type="button" class="kiln-card__tab is-active" id="shipping-tab" role="tab" data-kiln-tab="shipping" aria-controls="shipping-panel" aria-selected="true">交付安排</button>
								<button type="button" class="kiln-card__tab" id="note-tab" role="tab" data-kiln-tab="note" aria-controls="note-panel" aria-selected="false" tabindex="-1">订单备注</button>
							</div>
							<div class="kiln-card__body kiln-field-group" id="shipping-panel" role="tabpanel" aria-labelledby="shipping-tab" data-kiln-panel="shipping">
								<?php foreach ( [ 'method' => [ '交付方式', ORDER_METHODS ], 'slot' => [ '交付时段', ORDER_SLOTS ] ] as $name => [ $label, $values ] ) : ?>
									<div class="kiln-field">
										<label class="kiln-label" for="order-<?php echo $name; ?>"><?php echo $label; ?></label>
										<select class="kiln-select" id="order-<?php echo $name; ?>" name="<?php echo $name; ?>" data-kiln-listbox>
											<?php foreach ( $values as $option ) : ?><option><?php echo html( $option ); ?></option><?php endforeach; ?>
										</select>
									</div>
								<?php endforeach; ?>
							</div>
							<div class="kiln-card__body" id="note-panel" role="tabpanel" aria-labelledby="note-tab" data-kiln-panel="note" hidden>
								<?php order_note(); ?>
							</div>
						</div>
						<section class="kiln-card">
							<header class="kiln-card__head"><h2 class="kiln-card__title">商品信息</h2></header>
							<div class="kiln-card__body kiln-stack"><?php order_summary(); ?></div>
						</section>
					</section>
					<section class="kiln-card" id="delivery-preview" data-kiln-preview tabindex="-1" aria-label="交付单预览" hidden>
						<header class="kiln-card__head">
							<h2 class="kiln-card__title">交付单预览</h2>
							<span class="kiln-hint" data-preview-status></span>
						</header>
						<div class="kiln-card__body kiln-stack">
							<strong data-preview-title></strong>
							<dl class="kiln-kv">
								<?php foreach ( [ 'id' => '订单号', 'buyer' => '客户', 'method' => '交付方式', 'slot' => '交付时段' ] as $key => $text ) : ?>
									<div class="kiln-kv__row"><dt><?php echo $text; ?></dt><dd data-preview-field="<?php echo $key; ?>"></dd></div>
								<?php endforeach; ?>
							</dl>
							<div class="kiln-stack kiln-stack--sm">
								<strong>订单备注</strong>
								<p class="kiln-workbench__preview" data-preview-field="note"></p>
							</div>
						</div>
					</section>
				</div>
			</div>
		</form>
	</div>
	<?php
}
