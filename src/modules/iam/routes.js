export const iamRoutes = [
  {
    path: '/iam/venus/authByPhone',
    name: 'IamVenusAuthByPhone',
    component: () => import('./pages/venus/authByPhone/index.vue'),
    meta: {
      title: '手机验证码登录',
      module: 'iam',
    },
  },
]
