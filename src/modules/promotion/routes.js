export const promotionRoutes = [
  {
    path: '/promotion/venus/channel-activity/detail',
    name: 'PromotionVenusChannelActivityDetail',
    component: () => import('./pages/venus/channelActivity/detail/index.vue'),
    meta: {
      title: '渠道活动详情',
      module: 'promotion',
      requiresVenusAuth: true,
    },
  },
]
