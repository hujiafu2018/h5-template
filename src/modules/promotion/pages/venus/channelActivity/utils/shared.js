const outboundTastingScenes = [1210, 1110, 1211]

export function isOutboundTastingScene(scene) {
  return outboundTastingScenes.includes(Number(scene))
}

export const activityTypes = {
  social: {
    label: '联谊会',
    detail: { consumers: true, owners: true, subtype: true },
    subtypes: [
      { label: '联谊会', sceneList: [1220] },
      { label: '一对一联谊会', sceneList: [1221] },
    ],
  },
  tasting: {
    label: '品鉴会',
    detail: { outlet: true, consumers: true, owners: true, subtype: true },
    subtypes: [
      { label: '请进来', sceneList: [1200, 1100, 1201] },
      { label: '走出去', sceneList: outboundTastingScenes },
    ],
  },
  haige: {
    label: '嗨歌嗨舞嗨潭酒',
    detail: { outlet: true, consumers: true, owners: true, subtype: true, sales: true, haigeExpense: true },
    sceneList: [1223, 1224, 1226, 1227, 1228],
    subtypes: [
      { label: '消费者嗨歌嗨舞嗨潭酒', subScene: 20 },
      { label: '烟酒店嗨歌嗨舞嗨潭酒', subScene: 10 },
    ],
  },
  store: {
    label: '驻店活动',
    detail: { outlet: true, consumers: true, owners: true, sales: true, storeOptions: true },
    sceneList: [1214],
    subtypes: [],
  },
}

export function getActivitySceneParams(typeKey, subtypeCode) {
  const type = activityTypes[typeKey]
  if (!type) return { sceneList: [] }

  const selected = type.subtypes.find(item =>
    item.sceneList ? item.sceneList.includes(subtypeCode) : item.subScene === subtypeCode,
  )
  const sceneList = selected?.sceneList ?? type.sceneList ?? type.subtypes.flatMap(item => item.sceneList)
  return {
    sceneList,
    ...(selected?.subScene != null ? { subScene: selected.subScene } : {}),
  }
}

export function activityType(data) {
  const scene = Number(data.order?.scene)
  const subScene = Number(data.order?.subScene ?? data.subScene)
  const match = Object.entries(activityTypes).find(([key]) =>
    getActivitySceneParams(key).sceneList.includes(scene),
  )
  if (!match) return { category: '渠道活动', detail: {} }

  const [key, type] = match
  const subtype = type.subtypes.find(item =>
    item.sceneList?.includes(scene) || item.subScene === subScene,
  )
  return {
    key,
    category: type.label,
    detail: type.detail,
    subtype: subtype?.label ?? (type.subtypes.some(item => item.subScene != null)
      ? data.order?.subSceneName ?? data.subSceneName
      : undefined),
  }
}

export function formatTime(value) {
  if (value == null || value === '') return undefined
  const normalized = typeof value === 'string' && /^\d{4}-\d{2}-\d{2} /.test(value)
    ? value.replace(' ', 'T')
    : value
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return undefined

  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const activityStatusOptions = [
  { label: "申请审核中", value: "101" },
  { label: "申请审核失败", value: "198" },
  { label: "已撤回申请", value: "30" },
  { label: "待执行", value: "200" },
  { label: "执行中", value: "210" },
  { label: "已取消", value: "20" },
  { label: "待拍摄活动照片", value: "211" },
  { label: "照片审核中", value: "212" },
  { label: "照片审核失败", value: "213" },
  { label: "待报销餐费", value: "4011300" },
  { label: "餐费报销完成", value: "4011399" },
  { label: "餐费报销审批中", value: "4011301" },
  { label: "餐费报销失败", value: "4011303" },
  { label: "餐费报销撤回", value: "4011304" },
  { label: "待核验品鉴酒", value: "4012000" },
  { label: "品鉴酒部分核验", value: "4012201" },
  { label: "品鉴酒核验完成", value: "4012211" },
  { label: "品鉴酒核验失败", value: "4012221" },
  { label: "待经销商补酒", value: "4013010" },
  { label: "待经销商验盖", value: "4012020" },
  { label: "经销商部分补酒", value: "4013020" },
  { label: "经销商已补酒", value: "4013030" },
];
const activityStateLabels = {
  ...Object.fromEntries(activityStatusOptions.map(({ value, label }) => [value, label])),
  10: "待申请",
  11: "待提交申请",
  30: "已撤回",
  102: "待经销商确认",
  103: "经销商已同意",
  104: "经销商已拒绝",
  106: "业务区已同意",
  107: "业务区已拒绝",
  212: "活动照片审核中",
  213: "活动照片审核失败",
  300: "待报销",
  301: "餐费报销审核中",
  302: "餐费报销审核中",
  303: "报销失败",
  304: "报销申请撤回",
  399: "餐费报销完成",
  1000: "已完成",
};
const feeStatusLabels = { 300: "待报销餐费", 301: "餐费报销审核中", 302: "餐费报销审核中", 303: "餐费报销失败", 304: "餐费报销申请撤回", 399: "餐费报销完成" };
const wineStatusLabels = { 0: "待核验品鉴酒", 10: "待核验品鉴酒", 20: "待经销商验盖", 201: "品鉴酒部分核验通过", 211: "品鉴酒核验完成", 221: "品鉴酒核验失败" };
const replenishmentStatusLabels = { 10: "待经销商补酒", 20: "经销商部分补酒", 30: "经销商已补酒" };

const activityStatusColors = {
  10: '#F26B27',
  11: '#F26B27',
  20: '#5988FF',
  30: '#5988FF',
  101: '#6722AB',
  102: '#F26B27',
  103: '#30BF67',
  104: '#FF4D4D',
  105: '#F26B27',
  106: '#30BF67',
  107: '#FF4D4D',
  198: '#FF4D4D',
  200: '#F26B27',
  210: '#6722AB',
  211: '#F26B27',
  212: '#6722AB',
  213: '#FF4D4D',
  300: '#F26B27',
  301: '#6722AB',
  302: '#6722AB',
  303: '#FF4D4D',
  304: '#5988FF',
  399: '#30BF67',
  401: '#5988FF',
  1000: '#30BF67',
}
const wineStatusColors = {
  0: '#F26B27', 10: '#F26B27', 20: '#F26B27',
  201: '#30BF67', 210: '#6722AB', 211: '#30BF67', 221: '#FF4D4D',
}
const replenishmentStatusColors = { 10: '#F26B27', 20: '#30BF67', 30: '#30BF67' }

function statusItem(labels, colors, state) {
  const label = labels[state]
  return label ? { label, color: colors[state] } : null
}

export function getActivityStatuses(row) {
  const state = Number(row.state)
  const activityStatus = statusItem(activityStateLabels, activityStatusColors, state)
  const feeStatus = !isOutboundTastingScene(row.scene)
    ? statusItem(feeStatusLabels, activityStatusColors, row.feeEvidenceVerifyState)
    : null
  const replenishment = statusItem(replenishmentStatusLabels, replenishmentStatusColors, row.goodsEvidenceReplenishmentState)

  if (state === 401) {
    const wineStatus = statusItem(wineStatusLabels, wineStatusColors, row.goodsEvidenceVerifyState)
    return [wineStatus, feeStatus, replenishment].filter(Boolean)
  }
  if (state === 1000) return [activityStatus, feeStatus, replenishment].filter(Boolean)
  return [activityStatus].filter(Boolean)
}
