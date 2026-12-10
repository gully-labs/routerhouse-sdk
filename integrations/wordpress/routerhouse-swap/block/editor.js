/* RouterHouse Swap block: settings in the sidebar, a plain preview card in the editor (the live box shows on the site). */
( function ( wp ) {
	var el = wp.element.createElement;
	var __ = wp.i18n.__;
	var CHAINS = [
		{ label: 'Base', value: '8453' },
		{ label: 'BNB Chain', value: '56' },
		{ label: 'Robinhood Chain', value: '4663' },
		{ label: 'Kinetiq Elysium', value: '99901' },
	];
	wp.blocks.registerBlockType( 'routerhouse/swap', {
		edit: function ( props ) {
			var a = props.attributes;
			var set = function ( k ) { return function ( v ) { var o = {}; o[ k ] = v; props.setAttributes( o ); }; };
			var chain = CHAINS.filter( function ( c ) { return c.value === a.chain; } )[ 0 ] || CHAINS[ 0 ];
			return el( wp.element.Fragment, null,
				el( wp.blockEditor.InspectorControls, null,
					el( wp.components.PanelBody, { title: __( 'Swap box', 'routerhouse-swap' ) },
						el( wp.components.SelectControl, { label: __( 'Chain', 'routerhouse-swap' ), value: a.chain, options: CHAINS, onChange: set( 'chain' ) } ),
						el( wp.components.TextControl, { label: __( 'Sell (symbol or address)', 'routerhouse-swap' ), value: a.sell, onChange: set( 'sell' ) } ),
						el( wp.components.TextControl, { label: __( 'Buy (symbol or address)', 'routerhouse-swap' ), value: a.buy, onChange: set( 'buy' ) } ),
						el( wp.components.TextControl, { label: __( 'Starting amount', 'routerhouse-swap' ), value: a.amount, onChange: set( 'amount' ) } ),
						el( wp.components.SelectControl, { label: __( 'Theme', 'routerhouse-swap' ), value: a.theme, onChange: set( 'theme' ), options: [
							{ label: __( 'Follow the visitor', 'routerhouse-swap' ), value: 'auto' },
							{ label: __( 'Dark', 'routerhouse-swap' ), value: 'dark' },
							{ label: __( 'Light', 'routerhouse-swap' ), value: 'light' },
						] } )
					)
				),
				el( 'div', wp.blockEditor.useBlockProps( { style: { border: '1px solid #c3c4c7', borderRadius: '8px', padding: '16px' } } ),
					el( 'strong', null, 'RouterHouse Swap' ),
					el( 'p', { style: { margin: '8px 0 0' } }, chain.label + ( a.sell || a.buy ? ': ' + ( a.sell || '…' ) + ' → ' + ( a.buy || '…' ) : '' ) ),
					el( 'p', { style: { margin: '4px 0 0', opacity: 0.7 } }, __( 'The swap box shows on your site. Visitors sign in their own wallet.', 'routerhouse-swap' ) )
				)
			);
		},
		save: function () { return null; },
	} );
} )( window.wp );
