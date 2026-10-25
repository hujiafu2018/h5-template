export const hrmRoutes = [
  {
    path: '/hrm/offer',
    name: 'HrmOffer',
    component: () => import('./pages/Offer.vue'),
    meta: {
      title: 'Offer 确认',
      module: 'hrm',
    },
  },
  {
    path: '/hrm/roster/edit',
    name: 'HrmRosterEdit',
    component: () => import('./pages/RosterEdit.vue'),
    meta: {
      title: '花名册信息',
      module: 'hrm',
    },
  },
  // 兼容误配/手改路径；正式邀请链接仍是 /#/hrm/roster/edit?token=
  {
    path: '/hrm/onboarding/edit',
    name: 'HrmOnboardingEdit',
    component: () => import('./pages/RosterEdit.vue'),
    meta: {
      title: '入职信息登记',
      module: 'hrm',
    },
  },
]
