<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  queryChannelActivityDetail,
  queryChannelActivityPhotos,
  queryChannelActivityReimbursement,
  queryChannelActivitySales,
  queryHaigeParticipants,
} from './service'
import { activityType, activityTypes, formatTime, getActivityStatuses, isOutboundTastingScene } from '../utils/shared'

const route = useRoute()
const detail = reactive({ data: null, loading: false, error: '' })
const photos = reactive({ data: null, loading: false, error: '' })
const reimbursement = reactive({ data: null, loading: false, error: '' })
const sales = reactive({ data: null, loading: false, error: '' })
const participants = reactive({ data: null, loading: false, error: '' })

const activityId = computed(() => typeof route.query.id === 'string' ? route.query.id.trim() : '')
const data = computed(() => detail.data || {})
const type = computed(() => activityType(data.value))
const layout = computed(() => activityTypes[type.value.category]?.detail || {})
const haige = computed(() => Boolean(layout.value.haigeExpense))
const store = computed(() => Boolean(layout.value.storeOptions))
const sells = computed(() => Boolean(layout.value.sales))
const showReimbursement = computed(() =>
  !isOutboundTastingScene(data.value.order?.scene),
)
const place = computed(() => data.value.activityTimeSpace || {})
const extension = computed(() => place.value.activityTimeSpaceExtendBo || {})
const restaurant = computed(() => extension.value.restaurantInfo || {})
const appliedActors = computed(() => extension.value.actorFeeInfo || {})
const actualActors = computed(() => reimbursement.data?.actorFeeInfo || {})
const reimbursementId = computed(() => data.value.writeoffOrderVo?.id)

const exists = (value) => value !== null && value !== undefined && value !== ''
const display = (value, unit = '') => exists(value) ? `${value}${unit}` : '—'
const amount = (value) => exists(value)
  ? Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  : '—'
const money = (value) => exists(value) ? `${amount(value)} 元` : '—'
const list = (value) => Array.isArray(value) ? value : []
const mediaUrls = (urls) => list(urls).filter((url) => typeof url === 'string' && url.trim())

const activityName = computed(() => {
  const organizer = place.value.organizerName
  const name = data.value.sceneDesc || type.value.subtype || type.value.category
  return organizer ? `【${organizer}】的${name}` : name
})

const statuses = computed(() => {
  const items = getActivityStatuses({
    state: data.value.order?.state,
    scene: data.value.order?.scene,
    feeEvidenceVerifyState: data.value.writeoffOrderVo?.feeEvidenceVerifyState,
    goodsEvidenceVerifyState: data.value.writeoffOrderVo?.goodsEvidenceVerifyState,
    goodsEvidenceReplenishmentState: data.value.goodsEvidenceReplenishmentState,
  })
  return items.length || !data.value.statusDesc
    ? items
    : [{ label: data.value.statusDesc }]
})

const feeStatus = computed(() => statuses.value.find((status) => status.label.includes('餐费')))

function productRows(items) {
  return list(items).map((item) => ({
    product: typeof item === 'string' ? item : item.skuName || item.productName || item.commodityName || item.name,
    quantity: typeof item === 'string' ? undefined : item.qty,
  }))
}

function productSummary(items) {
  return items.map(({ product, quantity, unit }) =>
    exists(quantity) ? `${display(product)} × ${quantity}${unit || '瓶'}` : display(product),
  ).join('、') || '—'
}

const appliedWine = computed(() => productRows(data.value.goodsList))
const appliedGifts = computed(() => list(data.value.giftGoodsList).map((item) => {
  if (typeof item === 'string') return { product: item }
  return {
    skuId: String(item.skuId ?? '').trim(),
    product: item.skuName || item.productName || item.commodityName || item.name,
    quantity: item.qty ?? item.productApplyCount ?? item.count ?? item.applyQty,
    unit: item.unit || '瓶',
  }
}).filter((item) => item.product))

const tablesHeld = computed(() => restaurant.value.verifiedTableNum ?? restaurant.value.actualTableNum)
const fields = computed(() => [
  ...(layout.value.outlet ? [['举办网点', display(place.value.organizerName)]] : []),
  ['活动编号', display(data.value.order?.code)],
  ['经销商', display(type.value.category === '联谊会' ? place.value.organizerName : place.value.dealerName)],
  ['维护人', display(extension.value.maintainerInfo?.name)],
  ['活动类型', display(type.value.subtype || data.value.activityTypeName || type.value.category)],
  ['举办时间', display(formatTime(place.value.executeTime))],
  ['举办地点', display(place.value.address)],
  ['举办详细地址', display(place.value.landmark)],
  ...(haige.value ? [
    ['包间号', display(restaurant.value.roomNo)],
    ['申请桌数', display(restaurant.value.tableNum, ' 桌')],
    ['实际举办桌数', display(tablesHeld.value, ' 桌')],
  ] : []),
  ['申请餐费金额', money(data.value.feeRequirement?.amount)],
  ...(haige.value ? [
    ['兼职演艺人员数量', display(appliedActors.value.actorNum, ' 人')],
    ['兼职演艺人员费用', money(appliedActors.value.totalActorAmount)],
  ] : []),
  ['申请活动用酒', productSummary(appliedWine.value)],
  ...(sells.value ? [['申请销售赠品', productSummary(appliedGifts.value)]] : []),
  ...(store.value ? [
    ['是否使用伴手礼', Array.isArray(data.value.souvenirGoodsList)
      ? data.value.souvenirGoodsList.length ? '是' : '否'
      : '—'],
    ['优惠活动', display(place.value.description)],
  ] : []),
])

const people = computed(() => Array.isArray(data.value.activityPersonList) ? data.value.activityPersonList : null)
const consumers = computed(() => {
  if (haige.value) return list(participants.data?.consumerList)
  return list(data.value.activityConsumerPersonInfoList).length
    ? data.value.activityConsumerPersonInfoList
    : list(people.value).filter((item) => [50, 140].includes(Number(item.type)))
})
const owners = computed(() => haige.value
  ? list(participants.data?.orgList)
  : list(people.value).filter((item) => Number(item.type) === 20),
)
const legacyConsumers = computed(() => list(data.value.inStoreActivityPersonList).map((item) => ({
  category: { 120: '潭酒老客', 130: '意向客户' }[item.scene ?? item.type] ?? item.scene ?? item.type,
  quantity: item.activityPersonInfoExtendBo?.joinQty ?? item.joinQty ?? item.qty,
})))
const legacyConsumerCount = computed(() => legacyConsumers.value.reduce(
  (sum, row) => sum + Number(row.quantity || 0), 0,
))
const attendeeCount = computed(() => {
  if (haige.value) {
    return participants.data ? consumers.value.length + owners.value.length : undefined
  }
  if (!people.value && !consumers.value.length && !legacyConsumers.value.length) return undefined
  const others = list(people.value).filter((item) => ![50, 100, 140].includes(Number(item.type))).length
  return others + (consumers.value.length || legacyConsumerCount.value)
})

const signupCount = computed(() => {
  const records = data.value.testingOrderFfmVo?.tastingWineSignInOrderVo?.signInEvidenceVoList
  if (!Array.isArray(records)) return undefined
  return new Set(records.map((item) => item.employeeId)).size
})

const joinCount = (row) => row.activityPersonInfoExtendBo?.joinQty ?? row.joinQty ?? 0
const showLegacyConsumers = computed(() => store.value && !consumers.value.length && legacyConsumers.value.length > 0)
const consumerHeaders = computed(() => showLegacyConsumers.value
  ? ['消费者类型', '人数']
  : ['参会人姓名', '电话', '常驻地', ...(haige.value ? ['参加嗨歌嗨舞次数'] : [])],
)
const consumerRows = computed(() => {
  if (showLegacyConsumers.value) {
    return legacyConsumers.value.map((row) => [display(row.category), display(row.quantity)])
  }
  return consumers.value.map((row) => [
    display(row.name),
    display(row.contactPhoneNumber),
    display({ 10: '乡镇', 20: '市区' }[row.addressType] || row.addressTypeDesc || row.address),
    ...(haige.value ? [display(joinCount(row))] : []),
  ])
})
const ownerHeaders = computed(() => [
  ...(!haige.value ? ['参会人姓名', '电话'] : []),
  ...(haige.value ? ['网点名称', '网点ID', '参加嗨歌嗨舞次数'] : []),
  ...(!haige.value ? ['常驻地'] : []),
])
const ownerRows = computed(() => owners.value.map((row) => [
  ...(!haige.value ? [display(row.name), display(row.contactPhoneNumber)] : []),
  ...(haige.value ? [display(row.orgName), display(row.orgId), display(joinCount(row))] : []),
  ...(!haige.value ? [display({ 10: '乡镇', 20: '市区' }[row.addressType] || row.addressTypeDesc || row.address)] : []),
]))

const receivedWine = computed(() => list(data.value.scanVerifyWineList).map((item) => [
  display(item.skuName || item.productName || item.commodityName || item.name),
  display(item.receiveWineQty),
]))

const salesRows = computed(() => {
  const summary = sales.data
  if (!summary) return []
  const items = list(summary.itemList)
  const quantity = Number(summary.saleQty || 0)
  const hasSales = Number(summary.tradeInstanceCount || 0) > 0 || quantity > 0 ||
    items.length > 0 || list(summary.tradeInstanceList).length > 0
  if (haige.value && !hasSales) return []
  return [
    ['合计', quantity, amount(summary.totalAmount ?? 0)],
    ...items.map((item) => [
      display(item.itemName || item.spuName || item.skuName),
      Number(item.qty || 0),
      amount(item.amount ?? 0),
    ]),
  ]
})

const actualSalesGifts = computed(() => {
  const gifts = new Map()
  list(sales.data?.presentList).forEach((item, index) => {
    const skuId = String(item?.skuId ?? '').trim()
    const key = skuId || index
    const quantity = Number(item?.qty ?? 0)
    if (!Number.isFinite(quantity)) return

    const previous = gifts.get(key)
    const applied = skuId && appliedGifts.value.find(gift => gift.skuId === skuId)
    gifts.set(key, {
      product: previous?.product || item?.skuName || item?.spuName || item?.name || applied?.product,
      quantity: (previous?.quantity ?? 0) + quantity,
    })
  })
  return [...gifts.values()].filter(gift => gift.quantity > 0)
})

const activityMedia = computed(() => photos.data?.data ?? photos.data ?? {})
const photoGroups = computed(() => [
  { label: store.value ? '网点门头及堆头照片' : '用餐店招照片', urls: mediaUrls(activityMedia.value.restaurantPhotos) },
  { label: '活动现场执行照片', urls: mediaUrls(activityMedia.value.executePhotos) },
  { label: store.value ? '带菜购买记录照片' : '餐费购买记录照片', urls: mediaUrls(activityMedia.value.mealsMenuPhotos) },
  ...(store.value && ![2, 3].includes(Number(data.value.order?.tenantId ?? data.value.tenantId)) &&
    Array.isArray(activityMedia.value.giveSouvenirPhotoUrls)
    ? [{ label: '赠送伴手礼照片', urls: mediaUrls(activityMedia.value.giveSouvenirPhotoUrls) }]
    : []),
])
const videos = computed(() => mediaUrls(activityMedia.value.activityVideos))
const reimbursementFields = computed(() => [
  ...(haige.value ? [
    ['申请举办桌数', display(restaurant.value.tableNum, ' 桌')],
    ['实际举办桌数', display(tablesHeld.value, ' 桌')],
  ] : []),
  ['本次活动申请费用', money(reimbursement.data?.applyAmount)],
  ['餐费报销金额', money(reimbursement.data?.reimbursableAmount)],
  ['实际报销金额', money(reimbursement.data?.financeConfirmAmount)],
])
const reimbursementPhotos = computed(() => [
  { label: '发票照片及消费凭证', urls: mediaUrls(reimbursement.data?.invoiceImgUrl) },
  { label: '支付凭证（支付截图）', urls: mediaUrls(reimbursement.data?.paymentImgUrl) },
])
const actorFields = computed(() => [
  ['实际兼职演艺人员数量', display(actualActors.value.actorNumber, ' 人')],
  ['实际兼职演艺人员费用', money(actualActors.value.actorTotalAmount)],
  ['公司承担费用', money(actualActors.value.companyAfordActorAmount)],
  ['经销商承担费用', money(actualActors.value.agentAfordActorAmount)],
  ['实际报销金额', money(actualActors.value.financeConfirmActorAmount)],
])
const actorPhotos = computed(() => [
  { label: '兼职演艺人员现场活动照片', urls: mediaUrls(actualActors.value.actorImgUrl) },
  { label: '兼职演艺人员支付凭证', urls: mediaUrls(actualActors.value.payActorImgUrl) },
])

const sections = computed(() => [
  ['activity-info', '活动信息'],
  ['attendees', '参会人信息'],
  ['wine-collection', '扫码领酒'],
  ...(sells.value ? [['on-site-sales', '现场销售']] : []),
  ['activity-media', sells.value ? '活动现场照片和视频' : '活动现场照片'],
  ...(showReimbursement.value ? [['reimbursement', '报销信息']] : []),
])

let version = 0
function reset(block) {
  block.data = null
  block.loading = false
  block.error = ''
}

async function loadBlock(block, query, id, current = version) {
  block.loading = true
  block.error = ''
  try {
    const result = await query(id)
    if (current === version) block.data = result ?? null
  } catch (error) {
    if (current === version) block.error = error.message || '加载失败，请稍后重试'
  } finally {
    if (current === version) block.loading = false
  }
}

function loadPhotos() {
  return loadBlock(photos, queryChannelActivityPhotos, activityId.value)
}

function loadSales() {
  return loadBlock(sales, queryChannelActivitySales, activityId.value)
}

function loadParticipants() {
  participants.data = null
  return loadBlock(participants, queryHaigeParticipants, activityId.value)
}

function loadReimbursement() {
  if (!reimbursementId.value || !showReimbursement.value) return
  return loadBlock(reimbursement, queryChannelActivityReimbursement, reimbursementId.value)
}

async function load() {
  const current = ++version
  for (const block of [detail, photos, reimbursement, sales, participants]) reset(block)
  activeSection.value = 'activity-info'

  if (!activityId.value) {
    detail.error = '缺少活动 ID，无法查看活动详情'
    return
  }

  const photoRequest = loadPhotos()
  await loadBlock(detail, queryChannelActivityDetail, activityId.value, current)
  if (current !== version || detail.error) return
  if (!detail.data) {
    detail.error = '未查询到活动详情'
    return
  }

  await Promise.all([
    photoRequest,
    loadReimbursement(),
    sells.value ? loadSales() : undefined,
    haige.value ? loadParticipants() : undefined,
  ])
}

const activeSection = ref('activity-info')
const navigation = ref(null)
let scrollFrame = 0

function markSection(id) {
  if (activeSection.value === id) return
  activeSection.value = id
  const nav = navigation.value
  const button = nav?.querySelector(`[data-section="${id}"]`)
  if (button && nav) {
    const bounds = nav.getBoundingClientRect()
    const target = button.getBoundingClientRect()
    if (target.left < bounds.left || target.right > bounds.right) {
      nav.scrollTo({ left: nav.scrollLeft + target.left - bounds.left, behavior: 'smooth' })
    }
  }
}

function updateSection() {
  scrollFrame = 0
  if (!navigation.value) return
  const offset = navigation.value.getBoundingClientRect().bottom + 12
  let current = sections.value[0][0]
  for (const [id] of sections.value) {
    const section = document.getElementById(id)
    if (section && section.getBoundingClientRect().top <= offset) current = id
  }
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    current = sections.value[sections.value.length - 1][0]
  }
  markSection(current)
}

function scheduleUpdate() {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateSection)
}

function jump(id) {
  markSection(id)
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const videoGroup = computed(() => ({
  label: haige.value ? '现场数桌视频' : '活动视频',
  urls: videos.value,
  video: true,
}))

// 按页面顺序合并，用分组和序号定位，避免重复 URL 或异步加载改变当前项。
const previewItems = computed(() => {
  const groups = [
    ...photoGroups.value,
    ...(sells.value ? [videoGroup.value] : []),
    ...(showReimbursement.value ? reimbursementPhotos.value : []),
    ...(haige.value ? actorPhotos.value : []),
  ]
  return groups.flatMap(({ label, urls, video }) =>
    urls.map((url, index) => ({ key: label + ':' + index, label, url, video })),
  )
})
const previewDialog = ref(null)
const previewKey = ref('')
const previewIndex = computed(() => previewItems.value.findIndex(item => item.key === previewKey.value))
const currentMedia = computed(() => previewItems.value[previewIndex.value])

const previewTrack = ref(null)
const playingVideoKey = ref('')

function getActiveVideo() {
  return previewTrack.value?.children[previewIndex.value]?.querySelector('video')
}

async function playActiveVideo() {
  const video = getActiveVideo()
  if (!video || !previewDialog.value?.open) return
  try {
    await video.play()
  } catch {
    // 移动端可能限制有声音的自动播放，静音播放作为兼容方案。
    if (video !== getActiveVideo() || !previewDialog.value?.open) return
    video.muted = true
    try {
      await video.play()
    } catch {
      // 保留中央播放按钮，允许用户手动播放。
    }
  }
}

function toggleVideo() {
  const video = getActiveVideo()
  if (!video) return
  if (video.paused) {
    void playActiveVideo()
  } else {
    video.pause()
  }
}

watch(previewKey, async (key) => {
  await nextTick()
  if (key && key === previewKey.value) void playActiveVideo()
})

async function openPreview(group, index) {
  previewKey.value = group.label + ':' + index
  previewDialog.value.showModal()
  await nextTick()
  scrollToMedia(previewIndex.value, 'instant')
}

function scrollToMedia(index, behavior = 'smooth') {
  const track = previewTrack.value
  if (!track || index < 0) return
  track.scrollTo({ left: index * track.clientWidth, behavior })
}

function movePreview(step) {
  const items = previewItems.value
  if (items.length < 2) return
  scrollToMedia((previewIndex.value + step + items.length) % items.length)
}

function syncPreview() {
  const track = previewTrack.value
  if (!track || !track.clientWidth) return
  const index = Math.round(track.scrollLeft / track.clientWidth)
  const item = previewItems.value[index]
  if (item && item.key !== previewKey.value) {
    track.querySelectorAll('video').forEach(video => video.pause())
    previewKey.value = item.key
  }
}

function closePreview() {
  previewTrack.value?.querySelectorAll('video').forEach(video => video.pause())
  playingVideoKey.value = ''
  previewKey.value = ''
  previewDialog.value?.close()
}

watch(activityId, closePreview)
watch(activityId, load, { immediate: true })

onMounted(() => {
  document.body.classList.add('venus-channel-activity-open')
  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', scheduleUpdate)
})

onBeforeUnmount(() => {
  version += 1
  document.body.classList.remove('venus-channel-activity-open')
  window.removeEventListener('scroll', scheduleUpdate)
  window.removeEventListener('resize', scheduleUpdate)
  window.cancelAnimationFrame(scrollFrame)
})
</script>

<template>
  <div class="activity-page">
    <header class="top">
      <strong>后台管理系统</strong>
      <span>营销中心</span>
    </header>

    <main class="page-body">
      <article class="sheet">
        <header class="page-heading">
          <p class="breadcrumb">活动管理 / {{ type.category }} / 详情</p>
          <h1>{{ type.category.endsWith('活动') ? type.category : type.category + '活动' }}详情</h1>
          <div v-if="detail.data" class="event">
            <strong>{{ activityName }}</strong>
            <span
              v-for="status in statuses"
              :key="status.label"
              class="status"
              :style="{ '--status-color': status.color || '#f26b27' }"
            >{{ status.label }}</span>
          </div>
        </header>

        <p v-if="detail.loading" class="message" role="status">正在加载活动详情…</p>
        <div v-else-if="detail.error" class="message error" role="alert">
          <span>{{ detail.error }}</span>
          <button v-if="activityId" type="button" @click="load">重试</button>
        </div>

        <template v-else-if="detail.data">
          <nav ref="navigation" class="section-nav" aria-label="详情板块定位">
            <button
              v-for="[id, label] in sections"
              :key="id"
              :data-section="id"
              type="button"
              :aria-current="activeSection === id ? 'location' : undefined"
              @click="jump(id)"
            >{{ label }}</button>
          </nav>

          <section id="activity-info" class="card">
            <h2>活动信息</h2>
            <dl class="facts">
              <div v-for="[label, value] in fields" :key="label" class="fact">
                <dt>{{ label }}</dt>
                <dd>{{ value ?? '—' }}</dd>
              </div>
            </dl>
          </section>

          <section id="attendees" class="card">
            <h2>参会人信息</h2>
            <div class="participants-meta">
              <span>活动参会人 <strong>{{ display(attendeeCount, ' 人') }}</strong></span>
              <span>现场签到人数 <strong>{{ display(signupCount, ' 人') }}</strong></span>
            </div>
            <p v-if="participants.loading" class="message" role="status">正在加载参会人信息…</p>
            <div v-else-if="participants.error" class="message error" role="alert">
              <span>{{ participants.error }}</span>
              <button type="button" @click="loadParticipants">重试</button>
            </div>
            <div v-if="layout.consumers && !participants.loading && !participants.error" class="subsection">
              <div class="subhead">
                <h3>参会消费者</h3>
                <span>合计 {{ showLegacyConsumers ? legacyConsumerCount : consumers.length }} 人</span>
              </div>
              <div class="table-scroll" tabindex="0" role="region" aria-label="参会消费者">
                <table aria-label="参会消费者">
                  <thead>
                    <tr>
                      <th v-for="header in consumerHeaders" :key="header" scope="col">{{ header }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in consumerRows" :key="index">
                      <td v-for="(value, cellIndex) in row" :key="cellIndex">{{ value ?? '—' }}</td>
                    </tr>
                    <tr v-if="!consumerRows.length">
                      <td :colspan="consumerHeaders.length" class="empty">暂无数据</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div v-if="layout.owners && !participants.loading && !participants.error" class="subsection">
              <div class="subhead">
                <h3>参会店老板</h3>
                <span>合计 {{ owners.length }} 人</span>
              </div>
              <div class="table-scroll" tabindex="0" role="region" aria-label="参会店老板">
                <table aria-label="参会店老板">
                  <thead>
                    <tr>
                      <th v-for="header in ownerHeaders" :key="header" scope="col">{{ header }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in ownerRows" :key="index">
                      <td v-for="(value, cellIndex) in row" :key="cellIndex">{{ value ?? '—' }}</td>
                    </tr>
                    <tr v-if="!ownerRows.length">
                      <td :colspan="ownerHeaders.length" class="empty">暂无数据</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section id="wine-collection" class="card">
            <h2>扫码领酒</h2>
            <div class="table-scroll" tabindex="0" role="region" aria-label="扫码领酒">
              <table aria-label="扫码领酒">
                <thead>
                  <tr>
                    <th v-for="header in ['商品名称', '数量（瓶）']" :key="header" scope="col">{{ header }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, index) in receivedWine" :key="index">
                    <td v-for="(value, cellIndex) in row" :key="cellIndex">{{ value ?? '—' }}</td>
                  </tr>
                  <tr v-if="!receivedWine.length">
                    <td colspan="2" class="empty">暂无数据</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-if="sells" id="on-site-sales" class="card">
            <h2>现场销售</h2>
            <p v-if="sales.loading" class="message" role="status">正在加载销售数据…</p>
            <div v-else-if="sales.error" class="message error" role="alert">
              <span>{{ sales.error }}</span>
              <button type="button" @click="loadSales">重试</button>
            </div>
            <template v-else>
              <div class="table-scroll" tabindex="0" role="region" aria-label="现场销售">
                <table aria-label="现场销售">
                  <thead>
                    <tr>
                      <th v-for="header in ['品项', '销售数量（瓶）', '总金额（元）']" :key="header" scope="col">{{ header }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in salesRows" :key="index" :class="{ total: index === 0 }">
                      <td v-for="(value, cellIndex) in row" :key="cellIndex">{{ value ?? '—' }}</td>
                    </tr>
                    <tr v-if="!salesRows.length">
                      <td colspan="3" class="empty">暂无已完成销售单</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <h3 class="gift">实际销售赠品</h3>
              <div class="table-scroll" tabindex="0" role="region" aria-label="实际销售赠品">
                <table aria-label="实际销售赠品">
                  <thead>
                    <tr>
                      <th scope="col">商品名称</th>
                      <th scope="col">实际赠送（瓶）</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in actualSalesGifts" :key="index">
                      <td>{{ display(row.product) }}</td>
                      <td>{{ row.quantity }}</td>
                    </tr>
                    <tr v-if="!actualSalesGifts.length">
                      <td colspan="2" class="empty">暂无实际销售赠品</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </section>

          <section id="activity-media" class="card">
            <h2>{{ sells ? '活动现场照片和视频' : '活动现场照片' }}</h2>
            <p v-if="photos.loading" class="message" role="status">正在加载现场素材…</p>
            <div v-else-if="photos.error" class="message error" role="alert">
              <span>{{ photos.error }}</span>
              <button type="button" @click="loadPhotos">重试</button>
            </div>
            <template v-else>
              <div class="gallery">
                <section v-for="group in photoGroups" :key="group.label" class="gallery-group">
                  <header>
                    <h3>{{ group.label }}</h3>
                    <span v-if="group.urls.length">{{ group.urls.length }} 张</span>
                  </header>
                  <div v-if="group.urls.length" class="thumbs">
                    <button
                      v-for="(url, index) in group.urls"
                      :key="index"
                      type="button"
                      class="thumbnail"
                      :aria-label="group.label + ' ' + (index + 1) + '，查看大图'"
                      @click="openPreview(group, index)"
                    >
                      <img :src="url" :alt="group.label + ' ' + (index + 1)" loading="lazy" />
                    </button>
                  </div>
                  <p v-else class="empty">暂无照片</p>
                </section>
              </div>
              <section v-if="sells" class="subsection video-section">
                <div class="subhead">
                  <h3>{{ videoGroup.label }}</h3>
                  <span v-if="videos.length">{{ videos.length }} 个</span>
                </div>
                <div v-if="videos.length" class="videos">
                  <button
                    v-for="(url, index) in videos"
                    :key="index"
                    class="video-thumbnail"
                    type="button"
                    :aria-label="videoGroup.label + ' ' + (index + 1) + '，预览视频'"
                    @click="openPreview(videoGroup, index)"
                  >
                    <video :src="url" muted playsinline preload="metadata" aria-hidden="true" />
                    <span aria-hidden="true">▶</span>
                  </button>
                </div>
                <p v-else class="muted">暂无视频</p>
              </section>
            </template>
          </section>

          <section v-if="showReimbursement" id="reimbursement" class="card reimbursement">
            <header class="reimb-heading">
              <h2>报销信息</h2>
              <span v-if="feeStatus" class="status" :style="{ '--status-color': feeStatus.color || '#f26b27' }">{{ feeStatus.label }}</span>
            </header>
            <p v-if="reimbursement.loading" class="message" role="status">正在加载报销信息…</p>
            <div v-else-if="reimbursement.error" class="message error" role="alert">
              <span>{{ reimbursement.error }}</span>
              <button type="button" @click="loadReimbursement">重试</button>
            </div>
            <template v-else>
              <p v-if="!reimbursementId" class="muted">暂无报销记录</p>
              <section class="reimb-block">
                <h3>餐费报销</h3>
                <dl class="facts">
                  <div v-for="[label, value] in reimbursementFields" :key="label" class="fact">
                    <dt>{{ label }}</dt>
                    <dd>{{ value ?? '—' }}</dd>
                  </div>
                </dl>
                <h4>餐费报销凭证</h4>
                <div class="gallery proof">
                  <section v-for="group in reimbursementPhotos" :key="group.label" class="gallery-group">
                    <header>
                      <h3>{{ group.label }}</h3>
                      <span v-if="group.urls.length">{{ group.urls.length }} 张</span>
                    </header>
                    <div v-if="group.urls.length" class="thumbs">
                      <button
                        v-for="(url, index) in group.urls"
                        :key="index"
                        type="button"
                        class="thumbnail"
                        :aria-label="group.label + ' ' + (index + 1) + '，查看大图'"
                        @click="openPreview(group, index)"
                      >
                        <img :src="url" :alt="group.label + ' ' + (index + 1)" loading="lazy" />
                      </button>
                    </div>
                    <p v-else class="empty">暂无照片</p>
                  </section>
                </div>
              </section>
              <section v-if="haige" class="reimb-block">
                <h3>兼职演艺人员费用</h3>
                <dl class="facts">
                  <div v-for="[label, value] in actorFields" :key="label" class="fact">
                    <dt>{{ label }}</dt>
                    <dd>{{ value ?? '—' }}</dd>
                  </div>
                </dl>
                <h4>兼职演艺人员报销凭证</h4>
                <div class="gallery proof">
                  <section v-for="group in actorPhotos" :key="group.label" class="gallery-group">
                    <header>
                      <h3>{{ group.label }}</h3>
                      <span v-if="group.urls.length">{{ group.urls.length }} 张</span>
                    </header>
                    <div v-if="group.urls.length" class="thumbs">
                      <button
                        v-for="(url, index) in group.urls"
                        :key="index"
                        type="button"
                        class="thumbnail"
                        :aria-label="group.label + ' ' + (index + 1) + '，查看大图'"
                        @click="openPreview(group, index)"
                      >
                        <img :src="url" :alt="group.label + ' ' + (index + 1)" loading="lazy" />
                      </button>
                    </div>
                    <p v-else class="empty">暂无照片</p>
                  </section>
                </div>
              </section>
            </template>
          </section>
        </template>
      </article>
    </main>

    <dialog
      ref="previewDialog"
      class="preview"
      aria-label="图片和视频预览"
      @cancel.prevent="closePreview"
      @click.self="closePreview"
      @keydown.left="movePreview(-1)"
      @keydown.right="movePreview(1)"
    >
      <button type="button" class="close-preview" aria-label="关闭预览" @click="closePreview">
        <img src="https://img.tanjiu.cn/home/C613887498076098.png" alt="" />
      </button>
      <template v-if="currentMedia">
        <div ref="previewTrack" class="preview-track" @scroll.passive="syncPreview">
          <div v-for="item in previewItems" :key="item.key" class="preview-slide">
            <template v-if="item.video">
              <video
                :src="item.url"
                :aria-label="item.label"
                controls playsinline webkit-playsinline preload="metadata"
                @keydown.stop
                @play="item.key === previewKey ? playingVideoKey = item.key : $event.target.pause()"
                @pause="playingVideoKey === item.key && (playingVideoKey = '')"
                @ended="playingVideoKey === item.key && (playingVideoKey = '')"
              />
              <button
                v-if="previewKey === item.key && playingVideoKey !== item.key"
                class="preview-play"
                type="button"
                aria-label="播放视频"
                @click="toggleVideo"
              >▶</button>
            </template>
            <img v-else :src="item.url" :alt="item.label" loading="lazy" draggable="false" />
          </div>
        </div>
        <div class="preview-controls" aria-live="polite">
          <span>{{ currentMedia.label }}</span>
          <div v-if="previewItems.length > 1">
            <button type="button" @click="movePreview(-1)">上一项</button>
            {{ previewIndex + 1 }} / {{ previewItems.length }}
            <button type="button" @click="movePreview(1)">下一项</button>
          </div>
          <div class="preview-strip">
            <button v-for="(item, index) in previewItems" :key="item.key"
              type="button" :class="{ active: index === previewIndex }"
              :aria-label="item.label + ' ' + (index + 1)" @click="scrollToMedia(index)">
              <span v-if="item.video">▶</span>
              <img v-else :src="item.url" alt="" loading="lazy" />
            </button>
          </div>
        </div>
      </template>
    </dialog>
  </div>
</template>

<style scoped lang="scss">
// 避免 body 的 overflow-x: hidden 形成滚动容器，导致 sticky 失效。
:global(body.venus-channel-activity-open) {
  overflow-x: visible;
}

.activity-page {
  --purple: #60249f;
  --purple-deep: #531c89;
  --text: #25252d;
  --muted: #686977;
  --line: #e8e8ef;
  --table: #f5f5f9;
  min-height: 100vh;
  color: var(--text);
  background: #efedf5;
  font-size: 28px;
  line-height: 1.55;
}

h1, h2, h3, h4, p {
  margin: 0;
}

.top {
  position: sticky;
  z-index: 3;
  top: 0;
  display: flex;
  align-items: center;
  gap: 24px;
  height: 100px;
  padding: 0 28px;
  color: white;
  background: linear-gradient(105deg, #461878, #6323a9 47%, #4b1b7e);
}

.top strong {
  font-size: 34px;
  white-space: nowrap;
}

.top span {
  padding: 10px 20px;
  border-radius: 16px;
  background: #ffffff2e;
  font-size: 28px;
  font-weight: 600;
}

.page-body {
  min-width: 0;
  padding: 20px;
}

.sheet {
  padding: 22px;
  border: 1px solid #e8e4ef;
  border-radius: 24px;
  background: #fff;
}

.breadcrumb {
  margin-bottom: 10px;
  color: var(--muted);
  font-size: 24px;
}

h1 {
  font-size: 40px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

h2 {
  margin-bottom: 20px;
  font-size: 34px;
  line-height: 1.45;
}

h3 {
  font-size: 30px;
  line-height: 1.5;
}

h4 {
  margin: 22px 0 14px;
  font-size: 28px;
}

.event {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 16px;
}

.event strong {
  color: #44414a;
  font-size: 30px;
  overflow-wrap: anywhere;
}

.status {
  display: inline-block;
  padding: 4px 14px;
  border-radius: 10px;
  color: #904e20;
  color: color-mix(in srgb, var(--status-color) 65%, #27212b);
  background: #fff1e3;
  background: color-mix(in srgb, var(--status-color) 13%, white);
  font-size: 24px;
  white-space: nowrap;
}

.section-nav {
  position: sticky;
  top: 100px;
  z-index: 2;
  display: flex;
  gap: 24px;
  margin: 22px -1px 26px;
  border-bottom: 1px solid var(--line);
  background: white;
  overflow-x: auto;
  scrollbar-width: none;
}

.section-nav::-webkit-scrollbar {
  display: none;
}

.section-nav button {
  flex-shrink: 0;
  padding: 16px 6px 18px;
  border-bottom: 4px solid transparent;
  color: #64616e;
  background: transparent;
  font-size: 28px;
  font-weight: 600;
  white-space: nowrap;
}

.section-nav button[aria-current='location'] {
  border-color: var(--purple);
  color: var(--purple-deep);
}

.card {
  min-width: 0;
  margin-top: 22px;
  padding: 24px 20px 26px;
  border: 1px solid var(--line);
  border-radius: 20px;
  scroll-margin-top: 200px;
}

.participants-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 22px;
  margin-bottom: 18px;
  color: #555463;
}

.participants-meta strong {
  color: var(--text);
}

.subsection {
  min-width: 0;
  margin-top: 18px;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 16px;
}

.subhead {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 14px;
  margin-bottom: 14px;
}

.subhead span,
.muted {
  color: var(--muted);
  font-size: 24px;
}

.gift {
  margin: 18px 0 12px;
  font-size: 28px;
}

.video-section {
  background: #fcfbfe;
}

.videos {
  display: grid;
  gap: 20px;
}

.video-thumbnail {
  display: grid;
  place-items: center;
  padding: 0;
  background: transparent;

  span {
    grid-area: 1 / 1;
    z-index: 1;
    display: grid;
    place-items: center;
    height: 3rem;
    width: 3rem;
    line-height: 3rem;
    font-size: 1.25rem;
    color: white;
    background: #0008;
    border-radius: 50%;
  }
}

.videos video {
  grid-area: 1 / 1;
  pointer-events: none;
  display: block;
  width: 100%;
  max-height: 640px;
  border-radius: 12px;
  background: #29252d;
}

.reimbursement {
  padding-top: 0;
  margin-top: 30px;
}

.reimb-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
  margin: 0 -20px 22px;
  padding: 20px;
  border-radius: 20px 20px 0 0;
  color: #40215e;
  background: #f7f2fc;
}

.reimb-heading h2 {
  margin: 0;
}

.reimb-block h3 {
  margin-bottom: 14px;
}

.reimb-block + .reimb-block {
  margin-top: 26px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.message {
  margin: 24px 0;
  padding: 24px;
  text-align: center;
  color: var(--muted);
}

.message.error {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 20px;
  border-radius: 12px;
  color: #a93629;
  background: #fff5f1;
}

.message button {
  padding: 8px 16px;
  border-radius: 10px;
  color: var(--purple-deep);
  background: #f1e8fb;
}

.preview {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: calc(4rem + env(safe-area-inset-top)) 0 calc(10.5rem + env(safe-area-inset-bottom));
  border: 0;
  background: #111015;
  color: #fff;
  font-size: .9375rem;
  overscroll-behavior: contain;
}

.preview[open] {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

.preview::backdrop {
  background: #111015;
}

.preview-track {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  touch-action: pan-x pinch-zoom;
}

.preview-slide {
  position: relative;
  flex: 0 0 100%;
  min-width: 0;
  height: 100%;
  display: grid;
  place-items: center;
  scroll-snap-align: center;
}

.preview-slide img,
.preview-slide video {
  grid-area: 1 / 1;
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  max-height: 100%;
  object-fit: contain;
}

.preview-play {
  grid-area: 1 / 1;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4rem;
  padding: 0 0 0 .2rem;
  border-radius: 50%;
  background: #0009;
  color: white;
  font-size: 1.75rem;
  line-height: 1;
}

.close-preview {
  position: absolute;
  top: calc(.75rem + env(safe-area-inset-top));
  right: 1rem;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: .625rem;
  border-radius: 50%;
  background: #ffffff24;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

.preview-controls {
  width: 100%;
  padding: 0 1rem;
  position: absolute;
  bottom: calc(1rem + env(safe-area-inset-bottom));
  display: grid;
  gap: .625rem;
  text-align: center;

  div {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    justify-content: center;
  }

  button {
    padding: .75rem 1rem;
    border-radius: 2rem;
    color: white;
    background: #ffffff24;
  }
}

.preview-controls .preview-strip {
  justify-content: flex-start;
  overflow-x: auto;
  gap: .5rem;
  padding: .2rem;
  scrollbar-width: none;

  button {
    flex: 0 0 3rem;
    height: 3rem;
    padding: 0;
    border: 2px solid transparent;
    border-radius: .375rem;
    overflow: hidden;
  }

  button.active {
    border-color: white;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.facts {
  margin: 0;
  border-top: 1px solid var(--line);
  border-left: 1px solid var(--line);
}

.fact {
  display: grid;
  grid-template-columns: 42% minmax(0, 1fr);
}

.fact dt,
.fact dd {
  display: flex;
  align-items: center;
  min-height: 76px;
  margin: 0;
  padding: 14px 18px;
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
}

.fact dt {
  color: #555463;
  font-weight: 600;
  background: var(--table);
}

.table-scroll {
  overflow-x: auto;
  scrollbar-width: thin;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
  font-size: 26px;
  line-height: 1.5;
}

th,
td {
  border: 1px solid var(--line);
  padding: 14px 12px;
}

th {
  color: #555463;
  font-weight: 600;
  white-space: nowrap;
  background: var(--table);
}

th:first-child,
td:first-child {
  text-align: left;
  min-width: 130px;
}

.total {
  font-weight: 600;
  background: #f9f6fe;
}

td.empty {
  text-align: center;
  color: var(--muted);
}

.gallery {
  display: grid;
  gap: 18px;
}

.gallery-group {
  min-width: 0;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #fcfbfe;
}

.gallery-group header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 16px;
}

.gallery-group h3 {
  margin: 0;
  font-size: 28px;
  line-height: 1.5;
}

.gallery-group header span,
.gallery-group .empty {
  margin: 0;
  color: var(--muted);
  font-size: 24px;
}

.thumbs {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}

.thumbnail {
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 1px solid #e4dfeb;
  border-radius: 12px;
  background: #efebf3;
}

.thumbnail img {
  display: block;
  width: 100%;
  height: auto;
}
</style>
