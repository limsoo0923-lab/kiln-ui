<?php
/** Shared log policy. A short form submission preserves the other settings. */
namespace KilnUIExample;

const INITIAL = [ 'logging' => true, 'days' => 30 ];
const DAYS = [ 7, 30, 90 ];
const LOG_POLICY = [ 'level' => 'warning', 'mask' => true, 'limit' => 10000, 'threshold' => 8000 ];
const LEVELS = [ 'error' => '仅错误', 'warning' => '警告与错误', 'info' => '全部运行事件' ];

function policy_error( array $input ): array {
	foreach ( isset( $input['extended'] ) ? [ 'logging', 'mask' ] : [ 'logging' ] as $name ) {
		if ( array_key_exists( $name, $input ) && '1' !== $input[ $name ] ) {
			return [ $name, '请检查开关值。' ];
		}
	}
	if ( ! in_array( $input['days'] ?? null, array_map( 'strval', DAYS ), true ) ) {
		return [ 'days', '请选择 7、30 或 90 天。' ];
	}
	if ( isset( $input['extended'] ) ) {
		if ( ! is_string( $input['level'] ?? null ) || ! isset( LEVELS[ $input['level'] ] ) ) {
			return [ 'level', '请选择记录级别。' ];
		}
		foreach ( [ 'limit' => '日志上限', 'threshold' => '提醒阈值' ] as $key => $label ) {
			if ( ! is_string( $input[ $key ] ?? null ) || ! preg_match( '/^[1-9][0-9]{0,4}$/D', $input[ $key ] ) ) {
				return [ $key, $label . '应为 1 至 99999 的整数。' ];
			}
		}
		if ( (int) $input['threshold'] > (int) $input['limit'] ) {
			return [ 'threshold', '提醒阈值不能超过日志上限。' ];
		}
	}
	return [];
}

function parse_logs( array $input, array $previous = INITIAL ): ?array {
	if ( policy_error( $input ) ) {
		return null;
	}
	$base = [ 'logging' => isset( $input['logging'] ), 'days' => (int) $input['days'] ];
	if ( ! isset( $input['extended'] ) ) {
		return $base + array_intersect_key( $previous, LOG_POLICY );
	}
	return $base + [
		'level' => $input['level'], 'mask' => isset( $input['mask'] ),
		'limit' => (int) $input['limit'], 'threshold' => (int) $input['threshold'],
	];
}

function valid_logs( $value ): bool {
	if ( ! is_array( $value ) || ! is_bool( $value['logging'] ?? null ) || ! in_array( $value['days'] ?? null, DAYS, true ) ) {
		return false;
	}
	if ( 2 === count( $value ) ) {
		return true;
	}
	return 6 === count( $value ) && is_bool( $value['mask'] ?? null )
		&& is_string( $value['level'] ?? null ) && isset( LEVELS[ $value['level'] ] )
		&& is_int( $value['limit'] ?? null ) && is_int( $value['threshold'] ?? null )
		&& $value['threshold'] >= 1 && $value['threshold'] <= $value['limit'] && $value['limit'] <= 99999;
}

function render_logs( array $saved, string $endpoint, ?callable $hidden_fields = null, array $result = [], bool $long = false, string $other = '' ): void {
	$saved += LOG_POLICY;
	$failed = isset( $result['error'] );
	?>
	<div class="kiln-shell kiln-shell--narrow">
		<header class="kiln-page-header">
			<div class="kiln-page-header__copy">
				<h1 class="kiln-title" id="kiln-main" tabindex="-1"><?php echo $long ? '日志策略' : '日志设置'; ?></h1>
				<p class="kiln-subtitle"><?php echo $long ? '配置记录范围和容量。演示仅保存规则，不采集日志或发送提醒。' : '管理运行日志的记录和保留时间。'; ?></p>
			</div>
			<?php if ( $other ) : ?><a class="kiln-btn kiln-btn--secondary" href="<?php echo html( $other ); ?>"><?php echo $long ? '基础设置' : '完整策略'; ?></a><?php endif; ?>
		</header>
		<div class="kiln-stack">
			<div class="kiln-notice kiln-notice--<?php echo $failed ? 'danger' : 'success'; ?>" role="status" id="log-result" data-result data-field="<?php echo html( $result['field'] ?? '' ); ?>" <?php echo $result ? '' : 'hidden'; ?>>
				<div class="kiln-notice__content"><?php echo html( $result['error'] ?? '日志设置已保存。' ); ?></div>
			</div>
			<form class="kiln-stack" method="post" action="<?php echo html( $endpoint ); ?>" novalidate
				data-kiln-unsaved-guard data-log-settings="<?php echo $hidden_fields ? 'native' : 'async'; ?>"
				data-draft="<?php echo html( json_encode( $result['draft'] ?? null ) ); ?>">
				<?php if ( $hidden_fields ) { $hidden_fields(); } ?>
				<?php if ( $long ) : ?><input type="hidden" name="extended" value="1"><?php endif; ?>
				<section class="kiln-card">
					<?php if ( $long ) : ?><header class="kiln-card__head"><h2 class="kiln-card__title">记录范围</h2></header><?php endif; ?>
					<div class="kiln-card__body kiln-field-group">
						<div class="kiln-setting-row">
							<div class="kiln-setting-row__copy">
								<label class="kiln-setting-row__title" for="log-enabled">记录运行日志</label>
								<span class="kiln-hint" id="log-hint">关闭后停止记录新日志，已有日志仍按保留期限清理。</span>
							</div>
							<input class="kiln-switch" type="checkbox" role="switch" id="log-enabled" aria-describedby="log-hint" name="logging" value="1" <?php echo $saved['logging'] ? 'checked' : ''; ?>>
						</div>
						<div class="kiln-field">
							<label class="kiln-label" for="log-days">日志保留期限</label>
							<select class="kiln-select" id="log-days" name="days" data-kiln-listbox>
								<?php foreach ( DAYS as $day ) : ?>
									<option value="<?php echo $day; ?>" <?php echo $day === $saved['days'] ? 'selected' : ''; ?>><?php echo $day; ?> 天</option>
								<?php endforeach; ?>
							</select>
						</div>
						<?php if ( $long ) : ?>
							<div class="kiln-field">
								<label class="kiln-label" for="log-level">记录级别</label>
								<select class="kiln-select" id="log-level" name="level" data-kiln-listbox>
									<?php foreach ( LEVELS as $level => $label ) : ?>
										<option value="<?php echo $level; ?>" <?php echo $level === $saved['level'] ? 'selected' : ''; ?>><?php echo $label; ?></option>
									<?php endforeach; ?>
								</select>
							</div>
						<?php endif; ?>
					</div>
					<?php if ( ! $long ) : ?><footer class="kiln-card__foot"><?php log_actions(); ?></footer><?php endif; ?>
				</section>
				<?php if ( $long ) : ?>
					<section class="kiln-card">
						<header class="kiln-card__head"><h2 class="kiln-card__title">容量与隐私</h2></header>
						<div class="kiln-card__body kiln-field-group">
							<div class="kiln-setting-row">
								<div class="kiln-setting-row__copy">
									<label class="kiln-setting-row__title" for="log-mask">隐藏个人信息</label>
									<span class="kiln-hint" id="mask-hint">遮盖日志中的邮箱地址和电话号码。</span>
								</div>
								<input class="kiln-switch" type="checkbox" role="switch" name="mask" id="log-mask" aria-describedby="mask-hint" value="1" <?php echo $saved['mask'] ? 'checked' : ''; ?>>
							</div>
							<?php foreach ( [ 'limit' => '日志上限', 'threshold' => '提醒阈值' ] as $key => $label ) : ?>
								<div class="kiln-field">
									<label class="kiln-label" for="log-<?php echo $key; ?>"><?php echo $label; ?>（条）</label>
									<input class="kiln-input" type="text" inputmode="numeric" required name="<?php echo $key; ?>" id="log-<?php echo $key; ?>" value="<?php echo html( $saved[ $key ] ); ?>" aria-describedby="<?php echo $key; ?>-hint">
									<span class="kiln-hint" id="<?php echo $key; ?>-hint"><?php echo 'limit' === $key ? '允许保留 1 至 99999 条记录。' : '达到此数量时提醒，不能高于日志上限。'; ?></span>
								</div>
							<?php endforeach; ?>
						</div>
					</section>
					<footer class="kiln-save-bar kiln-save-bar--light" data-kiln-save-bar hidden>
						<div class="kiln-save-bar__info"><span class="kiln-save-bar__dot"></span>有未保存的修改</div>
						<div class="kiln-save-bar__actions"><?php log_actions(); ?></div>
					</footer>
				<?php endif; ?>
			</form>
		</div>
	</div>
	<?php
}

function log_actions(): void {
	?>
	<button class="kiln-btn kiln-btn--primary" type="submit" disabled>保存更改</button>
	<button class="kiln-btn kiln-btn--secondary" type="button" data-discard disabled>放弃修改</button>
	<?php
}
