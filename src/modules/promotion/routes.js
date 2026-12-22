export const promotionRoutes = [
  {
    path: '/promotion/venus/channel-activity/detail',
    name: 'PromotionVenusChannelActivityDetail',
    component: () => import('./pages/venus/channel-activity/Detail.vue'),
    meta: {
      title: '渠道活动详情',
      module: 'promotion',
      requiresVenusAuth: true,
    },
  },
]
