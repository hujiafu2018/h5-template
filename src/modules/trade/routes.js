import { products } from './pages/sausage/guide-content'

const guidePath = '/trade/sausage'
const guideTitle = '酒糟猪腊肉香肠食用方法'
const loadDetail = () => import('./pages/sausage/GuideDetail.vue')

export const tradeRoutes = [
  {
    path: guidePath,
    component: () => import('./pages/sausage/GuideLayout.vue'),
    meta: { module: 'trade' },
    children: [
      {
        path: '',
        name: 'TradeSausageGuide',
        component: () => import('./pages/sausage/GuideHome.vue'),
        meta: { title: guideTitle },
      },
      {
        path: 'bacon',
        name: 'TradeSausageBacon',
        component: loadDetail,
        props: { product: products.bacon },
        meta: { title: `${products.bacon.title}食用方法` },
      },
      {
        path: 'sausage',
        name: 'TradeSausageOriginal',
        component: loadDetail,
        props: { product: products.sausage },
        meta: { title: `${products.sausage.title}食用方法` },
      },
    ],
  },
]
