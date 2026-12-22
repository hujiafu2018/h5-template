export const iamRoutes = [
  {
    path: '/iam/venus/switchPosition',
    name: 'IamVenusSwitchPosition',
    component: () => import('./pages/venus/switchPosition/index.vue'),
    meta: { title: '切换岗位', module: 'iam', requiresVenusAuth: true },
  },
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
