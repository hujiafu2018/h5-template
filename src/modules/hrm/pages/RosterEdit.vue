<script setup>
import { computed, reactive, ref } from 'vue'

const storageKey = 'company-h5:hrm:roster-edit'

const defaultForm = {
  name: '',
  employeeNo: '',
  department: '',
  position: '',
  mobile: '',
  email: '',
  entryDate: '',
  employmentType: '正式',
  workCity: '',
  emergencyContact: '',
  emergencyMobile: '',
  remark: '',
}

const savedForm = JSON.parse(localStorage.getItem(storageKey) || 'null')
const form = reactive({ ...defaultForm, ...savedForm })
const savedAt = ref('')

const requiredFields = [
  ['name', '姓名'],
  ['employeeNo', '工号'],
  ['department', '部门'],
  ['position', '岗位'],
  ['mobile', '手机号'],
  ['entryDate', '入职日期'],
]

const completion = computed(() => {
  const total = requiredFields.length
  const done = requiredFields.filter(([key]) => String(form[key]).trim()).length
  return Math.round((done / total) * 100)
})

const missingFields = computed(() =>
  requiredFields.filter(([key]) => !String(form[key]).trim()).map(([, label]) => label),
)

function submitRoster() {
  if (missingFields.value.length) {
    window.alert(`请补充：${missingFields.value.join('、')}`)
    return
  }

  localStorage.setItem(storageKey, JSON.stringify(form))
  savedAt.value = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date())
}

function resetForm() {
  Object.assign(form, defaultForm)
  localStorage.removeItem(storageKey)
  savedAt.value = ''
}
</script>

<template>
  <main class="page-shell">
    <header class="page-header">
      <div>
        <p class="eyebrow">HRM</p>
        <h1>花名册信息</h1>
      </div>
      <div class="progress" aria-label="必填项完成度">
        <span>{{ completion }}%</span>
      </div>
    </header>

    <form class="roster-form" @submit.prevent="submitRoster">
      <section class="form-section">
        <h2>基础信息</h2>
        <label>
          <span>姓名</span>
          <input v-model.trim="form.name" type="text" placeholder="请输入姓名" autocomplete="name" />
        </label>
        <label>
          <span>工号</span>
          <input v-model.trim="form.employeeNo" type="text" placeholder="请输入工号" />
        </label>
        <label>
          <span>手机号</span>
          <input
            v-model.trim="form.mobile"
            type="tel"
            inputmode="tel"
            placeholder="请输入手机号"
            autocomplete="tel"
          />
        </label>
        <label>
          <span>邮箱</span>
          <input v-model.trim="form.email" type="email" placeholder="请输入邮箱" autocomplete="email" />
        </label>
      </section>

      <section class="form-section">
        <h2>任职信息</h2>
        <label>
          <span>部门</span>
          <input v-model.trim="form.department" type="text" placeholder="请输入部门" />
        </label>
        <label>
          <span>岗位</span>
          <input v-model.trim="form.position" type="text" placeholder="请输入岗位" />
        </label>
        <label>
          <span>入职日期</span>
          <input v-model="form.entryDate" type="date" />
        </label>
        <label>
          <span>用工类型</span>
          <select v-model="form.employmentType">
            <option>正式</option>
            <option>试用</option>
            <option>实习</option>
            <option>外包</option>
            <option>兼职</option>
          </select>
        </label>
        <label>
          <span>工作城市</span>
          <input v-model.trim="form.workCity" type="text" placeholder="请输入工作城市" />
        </label>
      </section>

      <section class="form-section">
        <h2>紧急联系人</h2>
        <label>
          <span>联系人</span>
          <input v-model.trim="form.emergencyContact" type="text" placeholder="请输入联系人姓名" />
        </label>
        <label>
          <span>联系电话</span>
          <input
            v-model.trim="form.emergencyMobile"
            type="tel"
            inputmode="tel"
            placeholder="请输入联系电话"
          />
        </label>
        <label class="full-row">
          <span>备注</span>
          <textarea v-model.trim="form.remark" rows="4" placeholder="请输入补充说明"></textarea>
        </label>
      </section>

      <p v-if="savedAt" class="save-tip">已保存 {{ savedAt }}</p>

      <footer class="action-bar">
        <button class="secondary-button" type="button" @click="resetForm">重置</button>
        <button class="primary-button" type="submit">保存花名册</button>
      </footer>
    </form>
  </main>
</template>

<style scoped lang="scss">
$app-bg: #f5f7fa;
$panel-bg: #ffffff;
$text-primary: #1f2933;
$text-secondary: #52616b;
$border-subtle: #e4e7eb;
$brand: #2f6f6d;
$brand-soft: #d6eee9;
$page-gutter: 32px;
$section-gap: 24px;
$section-padding: 32px;
$control-height: 88px;
$action-bar-height: 144px;

.page-shell {
  width: 750px;
  max-width: 750px;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  padding: max(36px, env(safe-area-inset-top)) $page-gutter
    calc($action-bar-height + 40px + env(safe-area-inset-bottom));
  background: $app-bg;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  min-width: 0;
  padding: 20px 0 36px;
}

.eyebrow {
  margin: 0 0 12px;
  color: $brand;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0;
}

h1,
h2,
p {
  margin-top: 0;
}

h1 {
  margin-bottom: 0;
  overflow-wrap: anywhere;
  font-size: 56px;
  line-height: 1.2;
}

h2 {
  margin-bottom: 28px;
  color: #334155;
  font-size: 32px;
  line-height: 1.35;
}

.progress {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 112px;
  height: 112px;
  border: 12px solid $brand-soft;
  border-top-color: $brand;
  border-radius: 50%;
  color: $brand;
  background: $panel-bg;
  font-size: 26px;
  font-weight: 800;
}

.roster-form {
  display: grid;
  gap: $section-gap;
}

.form-section {
  display: grid;
  gap: $section-gap;
  min-width: 0;
  padding: $section-padding;
  border: 1px solid $border-subtle;
  border-radius: 16px;
  background: $panel-bg;
}

label {
  display: grid;
  gap: 14px;
  min-width: 0;

  span {
    color: $text-secondary;
    font-size: 28px;
    line-height: 1.3;
  }
}

input,
select,
textarea {
  width: 100%;
  min-width: 0;
  min-height: $control-height;
  border: 1px solid #d9e2ec;
  border-radius: 16px;
  outline: none;
  background: $panel-bg;
  color: $text-primary;
  font-size: 32px;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:focus {
    border-color: $brand;
    box-shadow: 0 0 0 6px rgba(47, 111, 109, 0.14);
  }
}

input,
select {
  padding: 0 24px;
}

textarea {
  resize: vertical;
  padding: 24px;
  line-height: 1.5;
}

.save-tip {
  margin: 0 0 16px;
  color: $brand;
  font-size: 28px;
  text-align: center;
}

.action-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 20px;
  width: 750px;
  max-width: 750px;
  min-height: $action-bar-height;
  margin: 0 auto;
  padding: 24px $page-gutter calc(24px + env(safe-area-inset-bottom));
  border-top: 1px solid $border-subtle;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(20px);
}

.primary-button,
.secondary-button {
  min-height: 92px;
  border-radius: 16px;
  font-size: 32px;
  font-weight: 700;
}

.primary-button {
  color: #ffffff;
  background: $brand;
}

.secondary-button {
  color: #334155;
  background: #eef2f6;
}
</style>
