<?php
/** Isolated synthetic dataset. No access to store orders. Prices in cents. */
namespace KilnUIExample;

const ORDER_METHODS = [ '快递配送', '到店自提', '预约送货' ];
const ORDER_SLOTS = [ '不限时段', '上午', '下午', '晚间' ];
const ORDER_SCENARIOS = [
	'normal' => '标准演示', 'first' => '首次读取失败', 'refresh' => '刷新失败一次',
	'empty' => '没有订单', 'clear' => '没有待办', 'denied' => '无查看权限', 'readonly' => '仅查看',
	'revoke' => '提交时改为只读', 'timeout' => '备注未写入即超时', 'lost' => '备注写入后回执丢失',
	'unknown' => '备注写入后首次核对失败', 'conflict' => '备注版本冲突',
	'partial' => '归档部分失败', 'archiveLost' => '归档回执丢失', 'missing' => '缺少尺寸',
];

function demo_orders(): array {
	$orders = [];
	foreach ( [
		[ '手冲咖啡壶', '江南', 32800 ], [ '白瓷马克杯', '林嘉', 8900 ],
		[ '胡桃木托盘', '宋知远', 16900 ], [ '玻璃分享壶', '王晴', 13800 ],
		[ '陶瓷滤杯', '陈一凡', 12800 ], [ '手摇磨豆机', '许文', 45900 ],
		[ '亚麻杯垫', '周云', 3900 ], [ '密封储豆罐', '郭可', 9900 ],
	] as $i => [ $title, $buyer, $amount ] ) {
		$orders[ 'D' . ( 101 + $i ) ] = compact( 'title', 'buyer', 'amount' ) + [
			'status' => in_array( $i, [ 0, 2, 5 ], true ) ? '待处理' : '已付款',
			'date' => '2026-12-' . ( 18 - intdiv( $i, 2 ) ), 'version' => 1, 'note' => '', 'drawing' => false,
		];
	}
	return [ 'rows' => $orders, 'size' => 5, 'slow' => '', 'archiveFault' => 'D103', 'saveFault' => '' ];
}

function order_seed( bool $pilot, string $scenario = 'normal' ): array {
	$data = $pilot ? pilot_orders() : demo_orders();
	if ( 'empty' === $scenario ) {
		$data['rows'] = [];
	}
	foreach ( $data['rows'] as $id => $row ) {
		if ( 'clear' === $scenario && '待处理' === $row['status'] ) {
			$data['rows'][ $id ]['status'] = '已付款';
		}
		$data['rows'][ $id ]['paid'] = '已付款' === $data['rows'][ $id ]['status'];
	}
	$data['today'] = $pilot ? '2026-12-12' : '2026-12-18';
	$data['scenario'] = $scenario;
	$data['generation'] = bin2hex( random_bytes( 12 ) );
	$data['task'] = null;
	$data['pilot'] = $pilot;
	return $data;
}

function order_date( $s ): bool {
	return is_string( $s ) && preg_match( '/^\d{4}-\d{2}-\d{2}$/D', $s )
		&& checkdate( (int) substr( $s, 5, 2 ), (int) substr( $s, 8 ), (int) substr( $s, 0, 4 ) );
}

function order_page( array $data, array $query ): array {
	$q = is_string( $query['q'] ?? null ) ? trim( $query['q'] ) : '';
	$status = $query['status'] ?? '';
	$from = $query['from'] ?? '';
	$to = $query['to'] ?? '';
	$sort = ( $query['sort'] ?? '' ) === 'desc' ? 'desc' : 'asc';
	$counts = [ '' => 0, '已付款' => 0, '待处理' => 0, '已归档' => 0 ];
	if ( ! is_string( $status ) || ! isset( $counts[ $status ] ) ) {
		$status = '';
	}
	if ( ( '' !== $from && ! order_date( $from ) ) || ( '' !== $to && ! order_date( $to ) ) || ( $to && $from > $to ) ) {
		return [ 'error' => '请检查日期范围。' ];
	}
	$rows = [];
	foreach ( $data['rows'] as $id => $row ) {
		if ( $row['date'] < $from || ( $to && $row['date'] > $to )
			|| ( '' !== $q && false === stripos( $id . ' ' . $row['title'], $q ) ) ) {
			continue;
		}
		$counts['']++;
		$counts[ $row['status'] ]++;
		if ( ! $status || $status === $row['status'] ) {
			$rows[] = [ 'id' => $id ] + $row;
		}
	}
	// Fixtures are keyed in ascending ID order.
	if ( 'desc' === $sort ) {
		$rows = array_reverse( $rows );
	}
	$total = count( $rows );
	$size = $data['size'];
	$pages = (int) ceil( $total / $size );
	$page = max( 1, min( $pages, (int) ( $query['p'] ?? 1 ) ) );
	$rows = array_slice( $rows, ( $page - 1 ) * $size, $size );
	return compact( 'rows', 'counts', 'page', 'pages', 'total', 'size' ) + [
		'query' => compact( 'q', 'status', 'from', 'to', 'sort' ) + [ 'p' => $page ],
		'empty' => ! $data['rows'], 'today' => $data['today'], 'generation' => $data['generation'],
		'readonly' => 'readonly' === $data['scenario'], 'task' => $data['task'], 'scenario' => $data['scenario'],
	];
}

function order_action( array &$data, array $req ): array {
	$op = $req['op'] ?? '';
	$scenario = $data['scenario'];
	if ( 'reset' === $op && is_string( $req['scenario'] ?? null ) && isset( ORDER_SCENARIOS[ $req['scenario'] ] ) ) {
		$data = order_seed( $data['pilot'], $req['scenario'] );
		return [ 'reset' => true ];
	}
	if ( 'denied' === $scenario ) {
		return [ 'denied' => true, 'error' => '没有订单查看权限。' ];
	}
	$query = is_array( $req['query'] ?? null ) ? $req['query'] : [];
	if ( 'list' === $op || 'overview' === $op ) {
		$loaded = $op . '_loaded';
		$failed = $op . '_failed';
		if ( ! isset( $data[ $failed ] ) && ( 'first' === $scenario || ( 'refresh' === $scenario && isset( $data[ $loaded ] ) ) ) ) {
			$data[ $failed ] = true;
			return [ 'error' => '暂时无法读取订单。' ];
		}
		$data[ $loaded ] = true;
		if ( 'overview' === $op ) {
			$totals = order_page( $data, [] );
			$recent = [];
			foreach ( $data['rows'] as $id => $row ) {
				$recent[] = [ 'id' => $id ] + array_intersect_key( $row, array_flip( [ 'title', 'date', 'status', 'amount' ] ) );
			}
			usort( $recent, static function ( $a, $b ) {
				return [ $b['date'], $b['id'] ] <=> [ $a['date'], $a['id'] ];
			} );
			return [
				'counts' => $totals['counts'], 'today' => $data['today'],
				'recent' => array_slice( $recent, 0, 5 ),
				'pending' => array_slice( array_values( array_filter( $recent, static function ( $row ) {
					return '待处理' === $row['status'];
				} ) ), 0, 3 ),
			];
		}
		return order_page( $data, $query );
	}
	if ( 'open' !== $op && ( $req['generation'] ?? '' ) !== $data['generation'] ) {
		return [ 'error' => '演示已重置，请刷新列表。' ];
	}
	$id = is_string( $req['id'] ?? null ) ? $req['id'] : '';
	if ( in_array( $op, [ 'open', 'detail' ], true ) ) {
		if ( ! isset( $data['rows'][ $id ] ) ) {
			return [ 'error' => '找不到这笔订单，请返回订单列表。', 'missing' => true ];
		}
		if ( ! empty( $data['unverified'] ) && $data['unverified'] === $id ) {
			unset( $data['unverified'] );
			return [ 'error' => '暂时无法核对备注。' ];
		}
		$row = $data['rows'][ $id ];
		return $row + [
			'id' => $id, 'generation' => $data['generation'], 'method' => '快递配送', 'slot' => '不限时段',
			'readonly' => 'readonly' === $scenario || '已归档' === $row['status'],
			'delay' => $id === $data['slow'], 'missing' => 'missing' === $scenario,
		];
	}
	if ( 'revoke' === $scenario ) {
		$data['scenario'] = 'readonly';
	}
	if ( 'readonly' === $data['scenario'] ) {
		return [ 'readonly' => true, 'error' => '权限已变更，仅可查看订单。' ];
	}
	if ( 'save' === $op && isset( $data['rows'][ $id ] ) && is_string( $req['note'] ?? null ) ) {
		$row = &$data['rows'][ $id ];
		if ( '已归档' === $row['status'] ) {
			return [ 'readonly' => true, 'error' => '订单已归档，仅可查看。' ];
		}
		if ( 'conflict' === $scenario && ! isset( $data['conflict'] ) ) {
			$data['conflict'] = true;
			$row['note'] = '客户要求改为自提';
			$row['version']++;
		}
		if ( ( $req['version'] ?? null ) !== $row['version'] ) {
			return [ 'conflict' => true, 'error' => '备注已被其他人修改。' ];
		}
		if ( strlen( $req['note'] ) > 12000 ) {
			return [ 'error' => '备注过长，请缩短后重试。' ];
		}
		$shipping = isset( $req['method'] ) || isset( $req['slot'] );
		if ( $shipping && ( ! in_array( $req['method'] ?? null, ORDER_METHODS, true )
			|| ! in_array( $req['slot'] ?? null, ORDER_SLOTS, true ) ) ) {
			return [ 'error' => '请核对交付方式和时段。' ];
		}
		$fault = ! isset( $data['saveAttempt'] ) && ( 'timeout' === $scenario || ( 'normal' === $scenario && $id === $data['saveFault'] ) );
		$lost = ! isset( $data['saveAttempt'] ) && in_array( $scenario, [ 'lost', 'unknown' ], true );
		if ( $fault || $lost ) {
			$data['saveAttempt'] = true;
		}
		if ( ! $fault ) {
			if ( $shipping ) {
				$row['method'] = $req['method'];
				$row['slot'] = $req['slot'];
			}
			$row['note'] = $req['note'];
			$row['version']++;
		}
		if ( $lost && 'unknown' === $scenario ) {
			$data['unverified'] = $id;
		}
		return $fault || $lost ? [ 'unknown' => true ] : [ 'version' => $row['version'] ];
	}
	if ( 'archive' !== $op || ! is_array( $req['ids'] ?? null ) || ! $req['ids'] ) {
		return [ 'error' => '无效请求。' ];
	}
	$retry = ! empty( $req['retry'] );
	$task = $data['task'];
	$page = order_page( $data, $query );
	$allowed = array_column( $page['rows'] ?? [], 'id' );
	if ( $retry ) {
		if ( ! $task || $req['retry'] !== $task['key'] ) {
			return [ 'error' => '任务已更新，请刷新列表。' ];
		}
		$allowed = array_keys( $task['failed'] );
	} else {
		$task = [ 'key' => bin2hex( random_bytes( 8 ) ), 'done' => [], 'failed' => [] ];
	}
	$ids = $req['ids'];
	foreach ( $ids as $key ) {
		if ( ! is_string( $key ) || ! in_array( $key, $allowed, true ) || '已归档' === $data['rows'][ $key ]['status'] ) {
			return [ 'error' => '所选订单已变化，请刷新后核对。' ];
		}
	}
	foreach ( array_unique( $ids ) as $key ) {
		if ( $key === $data['archiveFault'] && ! isset( $data['archiveAttempt'] ) &&
			( 'partial' === $scenario || ( 'normal' === $scenario && $data['pilot'] ) ) ) {
			$data['archiveAttempt'] = true;
			$task['failed'][ $key ] = '归档服务暂不可用';
			continue;
		}
		$data['rows'][ $key ]['status'] = '已归档';
		$data['rows'][ $key ]['version']++;
		unset( $task['failed'][ $key ] );
		$task['done'][] = $key;
	}
	$data['task'] = $task;
	return 'archiveLost' === $scenario ? [ 'unknown' => true ] : [ 'task' => $task ];
}
