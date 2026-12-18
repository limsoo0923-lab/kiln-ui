<?php
/** Local Web example. Start with php -S 127.0.0.1:18917 docs/examples/web.php */
namespace KilnUIExample;

if ( 'cli-server' !== PHP_SAPI || '127.0.0.1' !== $_SERVER['REMOTE_ADDR'] || '127.0.0.1:18917' !== $_SERVER['HTTP_HOST'] ) {
	http_response_code( 403 );
	exit;
}
require_once __DIR__ . '/log-settings.php';
require_once __DIR__ . '/orders.php';
$pilot = '1' === ( $_GET['kiln_lab'] ?? '' ) && is_file( __DIR__ . '/../../tests/fixtures/order-pilot.php' );
if ( $pilot ) {
	require_once __DIR__ . '/../../tests/fixtures/order-pilot.php';
}
$path = parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH );
header( 'Cache-Control: no-store' );
$files = [
	'/orders.js' => [ __DIR__ . '/orders.js', 'text/javascript' ],
	'/log-settings.js'             => [ __DIR__ . '/log-settings.js', 'text/javascript' ],
	'/css/kiln-ui.min.css'         => [ __DIR__ . '/../../dist/css/kiln-ui.min.css', 'text/css' ],
	'/js/kiln-ui.min.js'           => [ __DIR__ . '/../../dist/js/kiln-ui.min.js', 'text/javascript' ],
	'/icons/kiln-ui.svg'           => [ __DIR__ . '/../../dist/icons/kiln-ui.svg', 'image/svg+xml' ],
];
if ( isset( $files[ $path ] ) ) {
	header( 'Content-Type: ' . $files[ $path ][1] );
	readfile( $files[ $path ][0] );
	exit;
}
require_once __DIR__ . '/entry.php';
$dir   = getenv( 'KILN_LOG_STORE' ) ?: __DIR__ . '/../../.tmp/log-settings';
$file  = $dir . '/settings.json';
$write = 'POST' === $_SERVER['REQUEST_METHOD'];
if ( '/orders-api' === $path ) {
	header( 'Content-Type: application/json' );
	if ( ! $write || 'orders' !== ( $_SERVER['HTTP_X_KILN_EXAMPLE'] ?? '' )
		|| 'http://127.0.0.1:18917' !== ( $_SERVER['HTTP_ORIGIN'] ?? '' ) ) {
		http_response_code( 403 );
		exit;
	}
	$req = json_decode( file_get_contents( 'php://input' ), true );
	if ( ! is_array( $req ) ) {
		http_response_code( 400 );
		exit;
	}
	$store = $dir . ( $pilot ? '/pilot.json' : '/orders.json' );
	if ( ( ! is_dir( $dir ) && ! mkdir( $dir, 0700, true ) ) ||
		! ( $lock = fopen( $store . '.lock', 'c' ) ) || ! flock( $lock, LOCK_EX ) ) {
		http_response_code( 503 );
		exit;
	}
	$old = is_file( $store ) ? json_decode( file_get_contents( $store ), true ) : null;
	$data = $old ?? order_seed( $pilot );
	$result = order_action( $data, $req );
	if ( $old !== $data && ( false === file_put_contents( $store . '.new', json_encode( $data ) )
		|| ! rename( $store . '.new', $store ) ) ) {
		http_response_code( 503 );
		exit;
	}
	fclose( $lock );
	echo json_encode( $result );
	exit;
}
$existing = 0 === strpos( $path, '/existing/' );
$paths = $existing
	? [ 'orders' => '/existing/orders', 'overview' => '/existing/overview', 'logs' => '/existing/logs', 'policy' => '/existing/policy' ]
	: [ 'orders' => '/', 'overview' => '/overview', 'logs' => '/logs', 'policy' => '/policy' ];
$page = array_search( $path, $paths, true );
$links = array_map( static function ( $url ) use ( $pilot ) {
	return $url . ( $pilot ? '?kiln_lab=1' : '' );
}, $paths );
$titles = [ 'overview' => '订单概览', 'orders' => '订单管理', 'logs' => '日志设置', 'policy' => '日志策略' ];
$logs = in_array( $page, [ 'logs', 'policy' ], true );
$saved = null;
if ( $logs || '/settings' === $path ) {
	if ( $write ) {
		if ( '/settings' !== $path || 'logs' !== ( $_SERVER['HTTP_X_KILN_EXAMPLE'] ?? '' )
			|| 'http://127.0.0.1:18917' !== ( $_SERVER['HTTP_ORIGIN'] ?? '' ) ) {
			http_response_code( 403 );
			exit;
		}
		if ( ( ! is_dir( $dir ) && ! mkdir( $dir, 0700, true ) )
			|| ! ( $lock = fopen( $file . '.lock', 'c' ) ) || ! flock( $lock, LOCK_EX ) ) {
			http_response_code( 503 );
			exit;
		}
	}
	$saved = is_file( $file ) ? json_decode( file_get_contents( $file ), true ) : INITIAL;
	if ( ! valid_logs( $saved ) ) {
		http_response_code( 500 );
		exit;
	}
	if ( $write ) {
		$saved = parse_logs( $_POST, $saved );
		if ( null === $saved ) {
			http_response_code( 422 );
			exit;
		}
		if ( false === file_put_contents( $file . '.new', json_encode( $saved ) ) || ! rename( $file . '.new', $file ) ) {
			http_response_code( 503 );
			exit;
		}
		fclose( $lock );
	}
	if ( '/settings' === $path ) {
		header( 'Content-Type: application/json' );
		echo json_encode( $saved );
		exit;
	}
}
$entry = false === $page;
if ( $entry ) {
	$page = in_array( $path, [ '/login', '/403', '/503' ], true ) ? substr( $path, 1 ) : '404';
	if ( 'login' !== $page ) {
		http_response_code( (int) $page );
	} elseif ( $write ) {
		if ( '2468' === ( $_POST['code'] ?? '' ) ) {
			header( 'Location: /overview', true, 303 );
			exit;
		}
		http_response_code( 422 );
	}
}
$sprite = '/icons/kiln-ui.svg';
$title = $entry ? ENTRY_TITLES[ $page ] : $titles[ $page ];
$active = $logs ? 'policy' : $page;

function render_content( string $page, array $links, ?array $saved, string $sprite, bool $pilot ): void {
	$endpoint = $pilot ? '/orders-api?kiln_lab=1' : '/orders-api';
	if ( null !== $saved ) {
		$long = 'policy' === $page;
		render_logs( $saved, '/settings', null, [], $long, $links[ $long ? 'logs' : 'policy' ] );
	} elseif ( 'overview' === $page ) {
		render_overview( $sprite, $endpoint, '', $links['orders'] );
	} else {
		render_orders( $sprite, $endpoint, $pilot, '', $links['overview'] );
	}
}
?>
<!doctype html>
<html lang="zh-CN">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title><?php echo html( $title ); ?> · Kiln 工作台</title>
	<link rel="stylesheet" href="/css/kiln-ui.min.css">
	<script defer src="/js/kiln-ui.min.js"></script>
	<?php if ( $logs ) : ?><script defer src="/log-settings.js"></script><?php elseif ( ! $entry ) : ?><script defer src="/orders.js"></script><?php endif; ?>
</head>
<body class="kiln-standalone">
<div class="kiln-admin">
<?php if ( $entry ) : ?>
	<?php render_entry( $page, $write ); ?>
<?php elseif ( $existing ) : ?>
	<!-- Existing host owns its header, navigation and main landmark. -->
	<header class="kiln-app-header">
		<div class="kiln-app-header__inner">
			<strong class="kiln-app-header__title">商户中心</strong>
			<nav class="kiln-app-header__nav" aria-label="主导航">
				<?php foreach ( [ 'overview', 'orders', 'policy' ] as $name ) : ?>
					<a class="kiln-app-header__link" href="<?php echo html( $links[ $name ] ); ?>#kiln-main" <?php echo $active === $name ? 'aria-current="page"' : ''; ?>><?php echo html( $titles[ $name ] ); ?></a>
				<?php endforeach; ?>
			</nav>
		</div>
	</header>
	<main><?php render_content( $page, $links, $saved, $sprite, $pilot ); ?></main>
<?php else : ?>
	<div class="kiln-app" data-kiln-app="kiln.example.sidebar">
		<a class="kiln-app__skip" href="#kiln-main">跳到主内容</a>
		<div class="kiln-app__dock">
			<aside class="kiln-app__sidebar">
				<div class="kiln-app__brand">
					<span class="kiln-app__mark" aria-hidden="true">K</span>
					<span class="kiln-app__name">Kiln 工作台</span>
					<button class="kiln-drawer__close kiln-app__close" type="button" data-kiln-drawer-close aria-label="关闭菜单"><?php icon( $sprite, 'x' ); ?></button>
				</div>
				<nav class="kiln-app__nav" id="kiln-nav" aria-label="主导航">
					<details open>
						<summary class="kiln-app__item">
							<?php icon( $sprite, 'folder' ); ?>业务管理
							<svg class="kiln-icon kiln-icon--sm kiln-app__caret" aria-hidden="true"><use href="/icons/kiln-ui.svg#chevron-right"></use></svg>
						</summary>
						<div class="kiln-app__children">
							<a class="kiln-app__item" href="<?php echo html( $links['overview'] ); ?>#kiln-main" <?php echo 'overview' === $active ? 'aria-current="page"' : ''; ?>><?php icon( $sprite, 'database' ); ?>订单概览</a>
							<a class="kiln-app__item" href="<?php echo html( $links['orders'] ); ?>#kiln-main" <?php echo 'orders' === $active ? 'aria-current="page"' : ''; ?>><?php icon( $sprite, 'file-text' ); ?>订单管理</a>
						</div>
					</details>
					<a class="kiln-app__item" href="<?php echo html( $links['policy'] ); ?>#kiln-main" <?php echo $logs ? 'aria-current="page"' : ''; ?>><?php icon( $sprite, 'settings' ); ?>日志策略</a>
					<details>
						<summary class="kiln-app__item">
							<?php icon( $sprite, 'book-open' ); ?>页面示例
							<svg class="kiln-icon kiln-icon--sm kiln-app__caret" aria-hidden="true"><use href="/icons/kiln-ui.svg#chevron-right"></use></svg>
						</summary>
						<div class="kiln-app__children">
							<?php foreach ( [ 'login' => 'key', 403 => 'shield-check', 404 => 'file-warning', 503 => 'circle-alert' ] as $code => $symbol ) : ?>
								<a class="kiln-app__item" href="/<?php echo $code; ?>"><?php icon( $sprite, $symbol ); echo html( ENTRY_TITLES[ $code ] ); ?></a>
							<?php endforeach; ?>
						</div>
					</details>
				</nav>
				<button type="button" class="kiln-btn kiln-btn--ghost kiln-app__collapse" aria-controls="kiln-nav" aria-expanded="true">
					<?php icon( $sprite, 'chevron-left' ); ?><span data-kiln-collapse>收起侧栏</span><span data-kiln-expand hidden>展开<span class="kiln-sr-only">侧栏</span></span>
				</button>
			</aside>
		</div>
		<div class="kiln-app__workspace">
			<header class="kiln-app__bar">
				<button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-app__menu" aria-label="打开菜单" aria-controls="kiln-menu" aria-haspopup="dialog" aria-expanded="false"><?php icon( $sprite, 'menu' ); ?></button>
				<ol class="kiln-breadcrumb" aria-label="当前位置">
					<li><?php echo $logs ? 'Kiln 工作台' : '业务管理'; ?></li>
					<li aria-current="page"><?php echo html( $title ); ?></li>
				</ol>
				<button type="button" class="kiln-btn kiln-btn--ghost kiln-app__account" data-kiln-drawer-open="kiln-account" aria-haspopup="dialog">
					<span class="kiln-avatar kiln-avatar--sm" aria-hidden="true">林</span>林溪
					<?php icon( $sprite, 'chevron-down' ); ?>
				</button>
			</header>
			<main><?php render_content( $page, $links, $saved, $sprite, $pilot ); ?></main>
		</div>
		<div class="kiln-drawer kiln-drawer--left kiln-app-drawer" id="kiln-menu" data-kiln-drawer aria-hidden="true" inert>
			<div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-label="导航菜单">
				<div class="kiln-drawer__body"></div>
			</div>
		</div>
		<?php info_drawer( 'kiln-account', '演示账户', [
			'姓名' => '林溪', '工作区' => 'Kiln 工作台', '订单管理' => '演示订单 · 查看、备注与归档', '日志设置' => '查看与修改',
		], $sprite ); ?>
	</div>
<?php endif; ?>
</div>
</body>
</html>
