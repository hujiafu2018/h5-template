import pxToViewport from 'postcss-px-to-viewport-8-plugin'

export default {
  plugins: [
    pxToViewport({
      viewportWidth: 750,
      propList: ['*', '!max-width'],
      unitPrecision: 5,
      viewportUnit: 'vw',
      fontViewportUnit: 'vw',
      selectorBlackList: ['.no-vw'],
      minPixelValue: 1,
      mediaQuery: false,
      // 保留业务页面的 750px 适配，第三方组件库自身尺寸不参与转换。
      exclude: [/[\\/]node_modules[\\/]/],
    }),
  ],
}
