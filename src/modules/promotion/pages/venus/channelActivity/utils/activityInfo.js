import { activityType, formatTime, isOutboundTastingScene } from './shared.js'

const hasValue = value => value != null && value !== ''
const withUnit = (value, unit) => hasValue(value) ? `${value} ${unit}` : undefined
const amount = value => hasValue(value)
  ? withUnit(Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), '元')
  : undefined
const records = value => Array.isArray(value) ? value.filter(Boolean) : []
const productName = item => item.skuName || item.productName || item.commodityName || item.name

function souvenirRows(detail) {
  const received = new Map()
  for (const item of records(detail.souvenirWineList)) {
    if (item.skuId == null || item.receiveWineQty == null) continue
    const skuId = String(item.skuId)
    received.set(skuId, (received.get(skuId) || 0) + (Number(item.receiveWineQty) || 0))
  }
  const prepared = new Map()
  for (const item of records(detail.testingOrderFfmVo?.prepareGoodsOrderVo?.prepareGoodsInfoVoList)) {
    if (Number(item.omsOrderScene) !== 797 || item.skuId == null) continue
    const skuId = String(item.skuId)
    const quantity = Number(item.receiveQty ?? item.obtainQty ?? item.qty ?? 1) || 0
    prepared.set(skuId, (prepared.get(skuId) || 0) + quantity)
  }
  return records(detail.souvenirGoodsList).filter(productName).map(item => {
    const skuId = String(item.skuId)
    return [
      productName(item),
      item.applyQty ?? item.qty ?? item.productApplyCount,
      received.get(skuId) ?? prepared.get(skuId) ?? item.receiveQty ?? item.obtainQty ?? item.receivedQty ?? 0,
    ]
  })
}

export function buildActivityInfo(detail, companions, salesSummary) {
  const { key, category, subtype } = activityType(detail)
  const order = detail.order || {}
  const scene = Number(order.scene)
  const store = key === 'store'
  const tasting = key === 'tasting'
  const haige = key === 'haige'
  const place = detail.activityTimeSpace || {}
  const extension = place.activityTimeSpaceExtendBo || {}
  const restaurant = extension.restaurantInfo || {}
  const actor = extension.actorFeeInfo || {}
  const fulfillment = detail.testingOrderFfmVo || {}
  const reason = fulfillment.executorSignInEvidenceVo?.resultReason
  const provider = fulfillment.prepareGoodsOrderVo?.goodsProviderPartner
  const fee = detail.feeRequirement?.amount
  const actualTables = restaurant.verifiedTableNum ?? restaurant.actualTableNum
  const activityName = tasting && subtype ? `${subtype}品鉴会` : subtype || category
  const typeName = haige
    ? order.subSceneName || detail.subSceneName || subtype || detail.activityTypeName || order.name || category
    : activityName
  const fields = [
    ['举办网点', place.organizerName],
    ...(store ? [['经销商', place.dealerName]] : []),
    ...(store && companions.length ? [['协同人', companions.join('、')]] : []),
    [tasting ? '品鉴会编号' : '活动编号', order.code],
    ['维护业务员', extension.maintainerInfo?.name],
    ['活动类型', typeName],
    ['举办时间', formatTime(place.executeTime)],
    ['举办地点', place.address],
    ...(reason ? [['不在举办地原因', reason]] : []),
    ['举办详细地址', place.landmark],
    ...(place.addressTypeDesc ? [['举办地类型', place.addressTypeDesc]] : []),
    ...(!store && !tasting || hasValue(restaurant.roomNo) ? [['包间号', restaurant.roomNo]] : []),
    ...(haige ? [['申请桌数', withUnit(restaurant.tableNum, '桌')]] : []),
    ...(haige && hasValue(actualTables) ? [['实际举办桌数', withUnit(actualTables, '桌')]] : []),
    ...(!isOutboundTastingScene(scene) && (!(store || tasting) || Number(fee) > 0)
      ? [['申请餐费金额', amount(fee)]]
      : []),
    ...(haige ? [
      ['兼职演艺人员数量', withUnit(actor.actorNum, '人')],
      ['兼职演艺人员费用', amount(actor.totalActorAmount)],
    ] : []),
    ...([1223, 1224].includes(scene) && hasValue(order.deliveryState) && records(detail.goodsList).length
      ? [['活动用酒发货状态', order.deliveryState]]
      : []),
    ...(Number(detail.replenishCount) > 0 ? [['上级经销商已补货', withUnit(detail.replenishCount, '瓶')]] : []),
    ...(!store && provider?.partnerName
      ? [['领酒网点', provider.partnerName + (Number(provider.providerBelongType) === 20 ? '（经销商直营网点）' : '')]]
      : []),
    ...(store || tasting || place.description ? [[store ? '优惠活动' : '活动目的', place.description]] : []),
  ]

  const tables = []
  const wine = records(detail.goodsList).filter(productName).map(item => [productName(item), item.qty])
  if (wine.length) tables.push({
    title: tasting || store ? '申请品鉴用酒' : '活动用酒',
    headers: ['商品名称', '申请数量（瓶）'],
    rows: wine,
  })

  if (store && ![2, 3].includes(Number(order.tenantId ?? detail.tenantId))) {
    const souvenirs = souvenirRows(detail)
    if (souvenirs.length) tables.push({
      title: '伴手礼',
      headers: ['商品名称', '申请（瓶）', '领用（瓶）'],
      rows: souvenirs,
    })
    else fields.push(['是否使用伴手礼', '否'])
  }

  if (store || haige) {
    const giftQuantities = new Map()
    for (const item of records(salesSummary?.presentList)) {
      if (item.skuId == null) continue
      const skuId = String(item.skuId)
      giftQuantities.set(skuId, (giftQuantities.get(skuId) || 0) + (Number(item.qty) || 0))
    }
    const gifts = records(detail.giftGoodsList).map(item => {
      const name = typeof item === 'string' ? item : productName(item)
      const quantity = item.applyQty ?? item.qty ?? item.productApplyCount ?? item.count
      const row = [name, quantity]
      if (store) row.push(salesSummary ? giftQuantities.get(String(item.skuId)) ?? 0 : undefined)
      return row
    }).filter(([name]) => name)
    if (gifts.length) tables.push({
      title: store ? '销售赠品' : '申请销售赠品',
      headers: ['商品名称', '申请数量（瓶）', ...(store ? ['实际赠送（瓶）'] : [])],
      rows: gifts,
    })
    else fields.push(['是否申请销售赠品', '否'])
  }

  const wineVerification = {
    title: store ? '品鉴用酒' : '领酒及核销明细',
    headers: ['商品名称', store || tasting ? '领用（瓶）' : '领酒数量（瓶）', '活动签到（瓶）', '核验通过（瓶）', '督查扣除（瓶）'],
    rows: records(detail.scanVerifyWineList).map(item => [
      productName(item), item.receiveWineQty, item.signCount, item.scanVerifiedWineQty, item.verificationDeductQty,
    ]),
  }
  return { fields, tables, wineVerification }
}
