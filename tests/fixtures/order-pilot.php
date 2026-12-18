<?php
// Internal acceptance fixture. Excluded from the distributable example.
namespace KilnUIExample;

function pilot_orders(): array {
	$orders = [];
	for ( $i = 1; $i <= 12; $i++ ) {
		$id = sprintf( 'K%02d', $i );
		$title = [ '透明', '黑色', '金色', '银色' ][ $i % 4 ] . '滑轨淋浴门';
		if ( 8 === $i ) {
			$title .= ' · 定制双向缓冲移门 UltraClearSlidingDoorWithSoftCloseExtraLongModel2026';
		}
		$orders[ $id ] = [
			'title' => $title, 'buyer' => '客户 ' . $i, 'amount' => 29900 + 1000 * ( $i - 1 ),
			'status' => 12 === $i ? '已归档' : ( $i % 2 ? '已付款' : '待处理' ),
			'date' => sprintf( '2026-12-%02d', $i ),
			'note' => 8 === $i ? str_repeat( "请提前与安装人员核对开门方向和墙面净宽。\n", 16 ) : '送达前请电话联系。',
			'drawing' => 8 === $i, 'version' => 1,
		];
	}
	return [
		'rows' => $orders, 'size' => 4, 'saveFault' => 'K02', 'archiveFault' => 'K03', 'slow' => 'K05',
	];
}
