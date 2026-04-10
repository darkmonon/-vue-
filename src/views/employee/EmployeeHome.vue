<template>
  <div
    class="emp-home page"
    :class="{ 'page--wide': tab === 'calendar' || tab === 'list' }"
  >
    <div class="emp-surface">
    <el-tabs v-model="tab" class="emp-tabs emp-tabs--pills">
      <el-tab-pane label="申请请假" name="apply">
        <el-card class="panel glass-panel apply-panel" shadow="never">
          <template #header>
            <div class="panel-head">
              <h2 class="panel-head__title">新建请假申请</h2>
              <p class="panel-head__desc">选择类型与起止日期后，系统按<strong>工作日</strong>自动计算天数</p>
            </div>
          </template>

          <el-form :model="apply" class="apply-form" label-position="top" :show-message="false">
            <div class="apply-stack">
              <section class="apply-block">
                <h3 class="apply-block__title">假期与日期</h3>
                <el-form-item label="假期类型" required>
                  <el-select
                    v-model="apply.leaveType"
                    placeholder="请选择"
                    class="apply-control"
                    @change="recalcDays"
                  >
                    <el-option label="年假" value="年假" />
                    <el-option label="病假" value="病假" />
                    <el-option label="事假" value="事假" />
                    <el-option label="婚假" value="婚假" />
                  </el-select>
                </el-form-item>
                <el-form-item label="起止日期" required>
                  <el-date-picker
                    v-model="dateRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    value-format="YYYY-MM-DD"
                    class="apply-control apply-daterange"
                    :disabled-date="disabledDate"
                    @change="onRange"
                  />
                  <p class="field-tip">仅可选今天及之后；与待审批或已同意的请假不可重叠。</p>
                </el-form-item>
              </section>

              <section class="apply-block apply-block--days">
                <h3 class="apply-block__title">请假天数</h3>
                <div v-if="apply.startDate && apply.endDate" class="days-stat">
                  <div class="days-stat__main">
                    <span class="days-stat__num">{{ apply.days }}</span>
                    <span class="days-stat__unit">个工作日</span>
                  </div>
                  <p class="days-stat__hint">根据上方起止日期自动计算，不可手动修改</p>
                </div>
                <div v-else class="days-empty">
                  <span class="days-empty__text">请先选择起止日期</span>
                </div>
                <el-alert
                  class="days-alert"
                  type="info"
                  :closable="false"
                  show-icon
                  title="计天说明"
                  description="默认周一至周五为工作日、周六日为休息；系统「工作日历」表中的日期可覆盖（如国庆放假、调休上班）。具体以管理端维护的数据为准。"
                />
              </section>

              <section class="apply-block">
                <h3 class="apply-block__title">事由说明</h3>
                <el-form-item label="关键词（选填，供 AI 参考）">
                  <div class="ai-toolbar">
                    <el-input
                      v-model="keywords"
                      placeholder="如：感冒、家里有事"
                      class="ai-toolbar__input"
                      clearable
                    />
                    <el-button type="primary" :loading="aiLoading" class="ai-toolbar__btn" @click="genAi">
                      <el-icon class="el-icon--left"><MagicStick /></el-icon>
                      AI 生成事由
                    </el-button>
                  </div>
                </el-form-item>
                <el-form-item label="请假理由" required>
                  <el-input
                    v-model="apply.reason"
                    type="textarea"
                    :rows="5"
                    placeholder="请填写事由，或点击「AI 生成事由」后在此修改"
                    class="apply-textarea"
                    maxlength="2000"
                    show-word-limit
                  />
                </el-form-item>
              </section>

              <section class="apply-block">
                <h3 class="apply-block__title">证明材料（选填）</h3>
                <p class="field-tip">可在提交申请时一并上传；病假等建议附上诊断证明。单个文件 ≤5MB，最多 5 个。</p>
                <el-upload
                  v-model:file-list="applyFileList"
                  :auto-upload="false"
                  :limit="5"
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  :before-upload="beforeApplyFileAdd"
                  :on-exceed="onApplyFileExceed"
                >
                  <el-button type="primary" plain>选择文件</el-button>
                </el-upload>
              </section>

              <div class="apply-footer">
                <el-button type="primary" size="large" class="submit-btn" :loading="submitLoading" @click="submitApply">
                  提交申请
                </el-button>
              </div>
            </div>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="我的申请" name="list">
        <el-card class="panel glass-panel" shadow="never">
          <template #header>
            <span class="panel-head-inline">我的申请记录</span>
          </template>
        <el-form :inline="true" class="filters">
          <el-form-item label="状态">
            <el-select v-model="filters.status" clearable placeholder="全部" style="width:120px">
              <el-option :value="0" label="待审批" />
              <el-option :value="1" label="已同意" />
              <el-option :value="2" label="已驳回" />
              <el-option :value="3" label="已撤销" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键词">
            <el-input
              v-model="filters.keyword"
              clearable
              placeholder="类型、理由模糊搜索"
              style="width:220px"
              @keyup.enter="searchList"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="searchList">查询</el-button>
            <el-button @click="resetListFilters">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table
          :data="list.records"
          class="list-table"
          border
          stripe
          table-layout="auto"
          style="width: 100%"
          v-loading="listLoading"
        >
          <el-table-column prop="leaveType" label="类型" min-width="96" />
          <el-table-column prop="startDate" label="开始" min-width="118" />
          <el-table-column prop="endDate" label="结束" min-width="118" />
          <el-table-column prop="days" label="天数" min-width="72" align="center" />
          <el-table-column prop="status" label="状态" min-width="96" align="center">
            <template #default="{ row }">{{ statusText(row.status) }}</template>
          </el-table-column>
          <el-table-column label="理由" min-width="280">
            <template #default="{ row }">
              <div class="reason-cell">
                <p class="reason-preview">{{ reasonPreview(row.reason) }}</p>
                <el-button type="primary" link size="small" @click="openMyDetail(row)">查看详情</el-button>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="申请时间" min-width="168">
            <template #default="{ row }">{{ formatListDt(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right" align="center">
            <template #default="{ row }">
              <el-button
                v-if="row.status === 0"
                type="danger"
                link
                size="small"
                @click="doWithdraw(row)"
              >
                撤销
              </el-button>
              <span v-else class="op-muted">—</span>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          class="pager"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="list.total"
          v-model:current-page="list.page"
          v-model:page-size="list.size"
          :page-sizes="[10, 20, 50]"
          @current-change="loadList"
          @size-change="onListSizeChange"
        />
        </el-card>

        <el-dialog v-model="myDetailVisible" title="申请详情" width="520px" destroy-on-close>
          <template v-if="myDetail">
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="类型">{{ myDetail.leaveType }}</el-descriptions-item>
              <el-descriptions-item label="起止">{{ myDetail.startDate }} 至 {{ myDetail.endDate }}</el-descriptions-item>
              <el-descriptions-item label="天数">{{ myDetail.days }}</el-descriptions-item>
              <el-descriptions-item label="状态">{{ statusText(myDetail.status) }}</el-descriptions-item>
              <el-descriptions-item label="申请时间">{{ formatListDt(myDetail.createdAt) }}</el-descriptions-item>
            </el-descriptions>
            <div class="detail-block">
              <div class="detail-label">请假理由</div>
              <div class="detail-text">{{ myDetail.reason }}</div>
            </div>
            <div v-if="myDetail.status === 1 || myDetail.status === 2" class="detail-block">
              <div class="detail-label">审批结果</div>
              <p v-if="myDetail.approverName" class="detail-meta">审批人：{{ myDetail.approverName }}</p>
              <div class="detail-text">{{ myDetail.approvalOpinion || '（无文字意见）' }}</div>
            </div>
            <div v-if="myDetail.status === 3" class="detail-block">
              <div class="detail-label">状态说明</div>
              <div class="detail-text">您已撤销该申请，不再占用请假日期。</div>
            </div>
            <div v-if="myDetail.status === 0" class="detail-block">
              <div class="detail-label">证明材料（选填）</div>
              <p class="field-tip">待审批时可上传，单个不超过 5MB，每单最多 5 个文件。</p>
              <el-upload :show-file-list="false" accept="image/*,.pdf,.doc,.docx" :http-request="doLeaveUpload">
                <el-button type="primary" plain size="small">上传附件</el-button>
              </el-upload>
            </div>
            <div v-if="myDetail.attachments && myDetail.attachments.length" class="detail-block">
              <div class="detail-label">已上传附件</div>
              <ul class="attach-list">
                <li v-for="a in myDetail.attachments" :key="a.id">
                  <el-button type="primary" link size="small" @click="downloadMyAtt(a)">{{
                    a.originalName
                  }}</el-button>
                </li>
              </ul>
            </div>
          </template>
        </el-dialog>
      </el-tab-pane>

      <el-tab-pane label="请假日历" name="calendar">
        <el-card class="panel glass-panel" shadow="never" v-loading="calLoading">
          <template #header>
            <div class="panel-head">
              <h2 class="panel-head__title">请假日历</h2>
              <p class="panel-head__desc">与「占用区间」一致：待审批、已同意占用新申请日期；已撤销、已驳回不占区间。</p>
            </div>
          </template>
          <el-calendar v-model="calViewDate" @panel-change="onCalPanelChange">
            <template #date-cell="{ data }">
              <div class="cal-cell">
                <span class="cal-day">{{ calDayNum(data.day) }}</span>
                <div class="cal-dots" aria-hidden="true">
                  <span
                    v-for="seg in segmentsForDay(data.day)"
                    :key="seg.id"
                    class="cal-dot"
                    :class="'cal-dot--s' + seg.status"
                    :title="seg.leaveType + ' ' + statusText(seg.status)"
                  />
                </div>
              </div>
            </template>
          </el-calendar>
          <div class="cal-legend">
            <span><i class="cal-dot cal-dot--s0" /> 待审批</span>
            <span><i class="cal-dot cal-dot--s1" /> 已同意</span>
            <span><i class="cal-dot cal-dot--s2" /> 已驳回</span>
            <span><i class="cal-dot cal-dot--s3" /> 已撤销</span>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="假期余额" name="bal">
        <el-card class="panel glass-panel" shadow="never">
          <template #header>
            <span class="panel-head-inline">年假余额</span>
          </template>
          <el-descriptions border :column="1" class="bal-desc" v-loading="balLoading">
            <el-descriptions-item label="年假总额">{{ bal.total }} 天</el-descriptions-item>
            <el-descriptions-item label="已用">{{ bal.used }} 天</el-descriptions-item>
            <el-descriptions-item label="剩余">{{ bal.remaining }} 天</el-descriptions-item>
          </el-descriptions>
          <el-button class="bal-refresh" @click="loadBal">刷新</el-button>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="个人信息" name="profile">
        <el-card class="panel glass-panel" shadow="never">
          <template #header>
            <span class="panel-head-inline">个人资料</span>
          </template>
          <el-form label-position="top" class="profile-form" :show-message="false">
            <el-form-item label="头像">
              <div class="avatar-row">
                <el-avatar :size="72" :src="avatarSrc" />
                <el-upload :show-file-list="false" accept="image/*" :http-request="doUpload">
                  <el-button type="primary" plain>上传头像</el-button>
                </el-upload>
              </div>
            </el-form-item>
            <el-form-item label="姓名">
              <el-input v-model="profile.name" placeholder="姓名" />
            </el-form-item>
            <el-form-item label="邮箱">
              <el-input v-model="profile.email" placeholder="邮箱" />
            </el-form-item>
            <el-form-item label="手机">
              <el-input v-model="profile.phone" placeholder="手机号" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveProfile">保存修改</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
    </el-tabs>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted, watch } from 'vue'
import {
  createApplication,
  downloadLeaveAttachmentFile,
  getApplication,
  getCalendarMonth,
  getMyOccupiedRanges,
  listMyApplications,
  uploadLeaveAttachment,
  withdrawApplication
} from '../../api/leave'
import { getMyBalance } from '../../api/balance'
import { generateLeaveReason } from '../../api/ai'
import { getWorkingDayCount } from '../../api/workCalendar'
import { getMe, updateMe, uploadAvatar } from '../../api/user'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MagicStick } from '@element-plus/icons-vue'
import { useStore } from 'vuex'

const store = useStore()
const tab = ref('apply')
const keywords = ref('')
const dateRange = ref(null)
const occupiedRanges = ref([])
const apply = reactive({
  leaveType: '',
  startDate: '',
  endDate: '',
  days: 0,
  reason: ''
})
const aiLoading = ref(false)
const submitLoading = ref(false)
/** 申请阶段待随提交一并上传的附件（el-upload 文件列表） */
const applyFileList = ref([])

const filters = reactive({ status: null, keyword: '' })
const list = reactive({ records: [], total: 0, page: 1, size: 10 })
const listLoading = ref(false)

const bal = reactive({ total: 0, used: 0, remaining: 0 })
const balLoading = ref(false)

const profile = reactive({ name: '', email: '', phone: '' })

/** 请假日历：当前面板日期与当月数据 */
const calViewDate = ref(new Date())
const calLoading = ref(false)
const calendarItems = ref([])

const avatarSrc = computed(() => {
  const u = store.state.auth.user
  return u?.avatarUrl || undefined
})

function toYmd(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function todayYmd() {
  return toYmd(new Date())
}

function disabledDate(time) {
  const day = toYmd(time)
  if (day < todayYmd()) return true
  for (const r of occupiedRanges.value) {
    if (day >= r.startDate && day <= r.endDate) return true
  }
  return false
}

/** 两闭区间 [a0,a1] 与 [b0,b1] 是否相交（日期字符串 yyyy-MM-dd 可字典序比较） */
function rangeOverlaps(startStr, endStr, ranges) {
  for (const r of ranges) {
    if (startStr <= r.endDate && endStr >= r.startDate) return true
  }
  return false
}

function onRange(val) {
  if (val && val.length === 2) {
    const startStr = val[0]
    const endStr = val[1]
    const t = todayYmd()
    if (startStr < t || endStr < t) {
      ElMessage.warning('不能选择今天之前的日期')
      dateRange.value = null
      apply.startDate = ''
      apply.endDate = ''
      apply.days = 0
      return
    }
    if (rangeOverlaps(startStr, endStr, occupiedRanges.value)) {
      ElMessage.warning('所选时间段与已有请假（待审批或已同意）重叠，请重新选择')
      dateRange.value = null
      apply.startDate = ''
      apply.endDate = ''
      apply.days = 0
      return
    }
    apply.startDate = startStr
    apply.endDate = endStr
    void recalcDays()
  } else {
    apply.startDate = ''
    apply.endDate = ''
    apply.days = 0
  }
}

/**
 * 与后端工作日历规则一致：默认周一至周五，表中国庆/劳动节等覆盖。
 */
async function recalcDays() {
  if (!apply.startDate || !apply.endDate) return
  const res = await getWorkingDayCount({
    startDate: apply.startDate,
    endDate: apply.endDate
  })
  if (res.code !== 200 || res.data == null) {
    apply.days = 0
    return
  }
  const d = res.data.days
  apply.days = typeof d === 'number' ? d : parseFloat(d)
  if (!apply.days || apply.days <= 0) {
    ElMessage.warning('请假区间内需至少包含一个工作日，请重新选择起止日期')
  }
}

async function loadOccupiedRanges() {
  const res = await getMyOccupiedRanges()
  if (res.code !== 200 || !res.data) return
  occupiedRanges.value = res.data
}

async function genAi() {
  if (!apply.startDate || !apply.endDate) {
    ElMessage.warning('请先选择起止日期')
    return
  }
  aiLoading.value = true
  try {
    const res = await generateLeaveReason({
      keywords: keywords.value || '个人事务',
      leaveType: apply.leaveType,
      days: apply.days,
      startDate: apply.startDate,
      endDate: apply.endDate
    })
    if (res.code !== 200 || !res.data) return
    apply.reason = res.data.text
    ElMessage.success('已生成，可再修改')
  } finally {
    aiLoading.value = false
  }
}

const APPLY_MAX_BYTES = 5 * 1024 * 1024

/** el-upload 选择文件时校验大小（阻止加入列表） */
function beforeApplyFileAdd(rawFile) {
  if (rawFile.size > APPLY_MAX_BYTES) {
    ElMessage.error('单个文件不超过 5MB')
    return false
  }
  return true
}

function onApplyFileExceed() {
  ElMessage.warning('最多选择 5 个文件')
}

async function submitApply() {
  if (!apply.leaveType || !apply.startDate || !apply.reason) {
    ElMessage.warning('请填写完整')
    return
  }
  if (!apply.days || apply.days <= 0) {
    ElMessage.warning('请假区间内需至少包含一个工作日')
    return
  }
  submitLoading.value = true
  try {
    const res = await createApplication(apply)
    if (res.code !== 200) return
    const newId = res.data
    const files = applyFileList.value.map((item) => item.raw).filter(Boolean)
    let fail = 0
    for (const file of files) {
      const up = await uploadLeaveAttachment(newId, file)
      if (up.code !== 200) {
        fail++
      }
    }
    applyFileList.value = []
    keywords.value = ''
    apply.reason = ''
    dateRange.value = null
    apply.startDate = ''
    apply.endDate = ''
    apply.days = 0
    apply.leaveType = ''
    await loadOccupiedRanges()
    if (fail > 0) {
      ElMessage.warning(`申请已提交，但有 ${fail} 个附件未上传成功，可在「我的申请」详情中补传`)
    } else {
      ElMessage.success(files.length ? '已提交申请并上传附件' : '已提交')
    }
    tab.value = 'list'
    loadList()
  } finally {
    submitLoading.value = false
  }
}

function statusText(s) {
  if (s === 0) return '待审批'
  if (s === 1) return '已同意'
  if (s === 2) return '已驳回'
  if (s === 3) return '已撤销'
  return ''
}

/** 日历格：日数字 */
function calDayNum(day) {
  if (day instanceof Date) {
    return String(day.getDate())
  }
  const s = String(day)
  const parts = s.split('-')
  return parts.length >= 3 ? parts[2].replace(/^0/, '') || parts[2] : s
}

/** 某日覆盖的请假条（与后端 calendar-month 区间相交） */
function segmentsForDay(day) {
  const d = String(day)
  return calendarItems.value.filter((seg) => d >= seg.startDate && d <= seg.endDate)
}

async function loadCalendarForView() {
  const d = calViewDate.value
  await loadCalendar(d.getFullYear(), d.getMonth() + 1)
}

async function loadCalendar(year, month) {
  calLoading.value = true
  try {
    const res = await getCalendarMonth(year, month)
    if (res.code === 200 && res.data) {
      calendarItems.value = res.data
    }
  } finally {
    calLoading.value = false
  }
}

/** 切换月份时拉取数据 */
function onCalPanelChange(date) {
  const d = date instanceof Date ? date : new Date(date)
  void loadCalendar(d.getFullYear(), d.getMonth() + 1)
}

async function doWithdraw(row) {
  try {
    await ElMessageBox.confirm('确定撤销该待审批申请？撤销后不再占用请假日期。', '撤销申请', {
      type: 'warning',
      confirmButtonText: '确定撤销',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  const res = await withdrawApplication(row.id)
  if (res.code !== 200) return
  ElMessage.success('已撤销')
  await loadOccupiedRanges()
  loadList()
}

/** 列表中理由只显示一行摘要，避免悬浮层铺满屏幕 */
function reasonPreview(text) {
  if (!text) return '—'
  const t = String(text).trim()
  const max = 96
  if (t.length <= max) return t
  return t.slice(0, max) + '…'
}

function formatListDt(v) {
  if (v == null || v === '') return '—'
  return String(v).replace('T', ' ').slice(0, 19)
}

const myDetailVisible = ref(false)
const myDetail = ref(null)

async function openMyDetail(row) {
  myDetailVisible.value = true
  myDetail.value = null
  const res = await getApplication(row.id)
  if (res.code === 200 && res.data) {
    myDetail.value = res.data
  } else {
    myDetail.value = row
  }
}

async function doLeaveUpload({ file }) {
  if (!myDetail.value) return
  const res = await uploadLeaveAttachment(myDetail.value.id, file)
  if (res.code !== 200) return
  ElMessage.success('已上传')
  const r = await getApplication(myDetail.value.id)
  if (r.code === 200 && r.data) {
    myDetail.value = r.data
  }
}

function downloadMyAtt(a) {
  if (!myDetail.value) return
  void downloadLeaveAttachmentFile(myDetail.value.id, a.id, a.originalName)
}

function searchList() {
  list.page = 1
  loadList()
}

function resetListFilters() {
  filters.status = null
  filters.keyword = ''
  list.page = 1
  loadList()
}

function onListSizeChange() {
  list.page = 1
  loadList()
}

async function loadList() {
  listLoading.value = true
  try {
    const params = {
      status: filters.status,
      page: list.page,
      size: list.size
    }
    if (filters.keyword && filters.keyword.trim()) {
      params.keyword = filters.keyword.trim()
    }
    const res = await listMyApplications(params)
    if (res.code !== 200 || !res.data) return
    const p = res.data
    list.records = p.records
    list.total = p.total
  } finally {
    listLoading.value = false
  }
}

async function loadBal() {
  balLoading.value = true
  try {
    const res = await getMyBalance()
    if (res.code !== 200 || !res.data) return
    bal.total = res.data.total
    bal.used = res.data.used
    bal.remaining = res.data.remaining
  } finally {
    balLoading.value = false
  }
}

async function loadProfile() {
  const res = await getMe()
  if (res.code !== 200 || !res.data) return
  profile.name = res.data.name
  profile.email = res.data.email || ''
  profile.phone = res.data.phone || ''
}

async function saveProfile() {
  const res = await updateMe({
    name: profile.name,
    email: profile.email,
    phone: profile.phone
  })
  if (res.code !== 200 || !res.data) return
  store.commit('auth/setAuth', {
    token: store.state.auth.token,
    user: {
      ...store.state.auth.user,
      name: res.data.name
    }
  })
  ElMessage.success('已保存')
}

async function doUpload({ file }) {
  const res = await uploadAvatar(file)
  if (res.code !== 200 || res.data == null) return
  store.commit('auth/setAuth', {
    token: store.state.auth.token,
    user: { ...store.state.auth.user, avatarUrl: res.data }
  })
  ElMessage.success('头像已更新')
}

watch(tab, (v) => {
  if (v === 'apply') loadOccupiedRanges()
  if (v === 'list') loadList()
  if (v === 'calendar') loadCalendarForView()
  if (v === 'bal') loadBal()
  if (v === 'profile') loadProfile()
})

onMounted(() => {
  loadBal()
  loadOccupiedRanges()
})
</script>

<style scoped>
.emp-home.page {
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  padding: 0 0 36px;
}
.emp-home.page--wide {
  max-width: 1180px;
}

/* 外层：与深色背景融为一体的磨砂壳，避免「白块悬浮」割裂感 */
.emp-surface {
  border-radius: 18px;
  padding: 14px 14px 18px;
  background: linear-gradient(
    165deg,
    rgba(255, 255, 255, 0.07) 0%,
    rgba(255, 255, 255, 0.02) 40%,
    rgba(15, 23, 42, 0.35) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.2) inset,
    0 24px 48px -16px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

/* 分段导航：药丸式选中，去掉细下划线 */
.emp-tabs--pills :deep(.el-tabs__header) {
  margin: 0 0 18px;
  padding: 5px;
  background: rgba(2, 6, 23, 0.55);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.07);
}

.emp-tabs--pills :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.emp-tabs--pills :deep(.el-tabs__nav-scroll) {
  overflow: visible;
}

.emp-tabs--pills :deep(.el-tabs__item) {
  font-size: 14px;
  font-weight: 600;
  color: #94a3b8 !important;
  padding: 10px 16px !important;
  height: auto !important;
  line-height: 1.35 !important;
  border-radius: 10px !important;
  margin: 0 2px !important;
  transition:
    color 0.2s,
    background 0.2s,
    box-shadow 0.2s;
}

.emp-tabs--pills :deep(.el-tabs__item:hover) {
  color: #e2e8f0 !important;
  background: rgba(255, 255, 255, 0.06);
}

.emp-tabs--pills :deep(.el-tabs__item.is-active) {
  color: #fff !important;
  font-weight: 700;
  background: linear-gradient(135deg, #0e7490 0%, #0891b2 45%, #6366f1 100%);
  box-shadow: 0 6px 20px rgba(8, 145, 178, 0.35);
}

.emp-tabs--pills :deep(.el-tabs__active-bar) {
  display: none !important;
}

.emp-tabs--pills :deep(.el-tabs__nav-next),
.emp-tabs--pills :deep(.el-tabs__nav-prev) {
  color: #cbd5e1;
}

/* 内层业务卡：浅灰底、小圆角，与外层深色壳形成层次 */
.emp-surface .panel.glass-panel {
  background: rgba(248, 250, 252, 0.97) !important;
  border: 1px solid rgba(148, 163, 184, 0.28) !important;
  border-radius: 14px !important;
  box-shadow: 0 8px 30px -12px rgba(15, 23, 42, 0.2) !important;
}

.emp-surface .panel.glass-panel :deep(.el-card__header) {
  padding: 14px 18px !important;
  background: linear-gradient(180deg, #fff 0%, #f8fafc 100%) !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2) !important;
}

.emp-surface .panel.glass-panel :deep(.el-card__body) {
  padding: 16px 18px 20px !important;
}

.panel {
  overflow: hidden;
}
.apply-panel :deep(.el-card__body) {
  padding-top: 8px !important;
}

.panel-head__title {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #0f172a 0%, #334155 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.panel-head__desc {
  margin: 0;
  font-size: 13px;
  color: #64748b;
  line-height: 1.55;
}
.panel-head-inline {
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.apply-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.apply-block {
  padding-bottom: 4px;
  border-bottom: 1px solid #f0f3f8;
}
.apply-block:last-of-type {
  border-bottom: none;
  padding-bottom: 0;
}

.apply-block__title {
  margin: 0 0 14px;
  font-size: 13px;
  font-weight: 700;
  color: #475569;
  padding-left: 12px;
  border-left: 4px solid #06b6d4;
  line-height: 1.3;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.apply-block--days {
  border-bottom: none;
  padding: 14px 16px;
  margin: 0 -2px;
  background: linear-gradient(145deg, #f0fdfa 0%, #f8fafc 50%, #f5f3ff 100%);
  border-radius: 12px;
  border: 1px solid rgba(6, 182, 212, 0.18);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.apply-form :deep(.el-form-item__label) {
  font-weight: 500;
  color: #475569;
}

.apply-control {
  width: 100%;
}
.apply-daterange {
  width: 100%;
  max-width: 100%;
}

.field-tip {
  margin: 8px 0 0;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.45;
}

.days-stat {
  text-align: center;
  padding: 8px 0 12px;
}
.days-stat__main {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
}
.days-stat__num {
  font-size: 44px;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  background: linear-gradient(135deg, #0891b2 0%, #6366f1 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.days-stat__unit {
  font-size: 15px;
  color: #64748b;
  font-weight: 500;
}
.days-stat__hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

.days-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 56px;
  margin-bottom: 10px;
  border: 1px dashed rgba(100, 116, 139, 0.35);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.65);
}
.days-empty__text {
  font-size: 14px;
  color: #94a3b8;
}

.days-alert {
  margin-top: 4px;
}
.days-alert :deep(.el-alert__title) {
  font-weight: 600;
}
.days-alert :deep(.el-alert__description) {
  margin-top: 4px;
  line-height: 1.55;
}

.ai-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: stretch;
}
.ai-toolbar__input {
  flex: 1;
  min-width: 200px;
}
.ai-toolbar__btn {
  flex-shrink: 0;
}

.apply-textarea :deep(textarea) {
  font-size: 14px;
  line-height: 1.6;
}

.apply-footer {
  display: flex;
  justify-content: center;
  padding-top: 12px;
}
.submit-btn {
  min-width: 240px;
  height: 48px !important;
  border-radius: 14px !important;
  font-weight: 700 !important;
  letter-spacing: 0.08em;
  font-size: 15px !important;
  border: none !important;
  background: linear-gradient(135deg, #0891b2 0%, #06b6d4 45%, #22d3ee 100%) !important;
  box-shadow: 0 12px 28px -6px rgba(6, 182, 212, 0.45);
  transition:
    transform 0.2s,
    box-shadow 0.2s;
}
.submit-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 16px 32px -8px rgba(6, 182, 212, 0.55);
}

.filters {
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.pager {
  margin-top: 20px;
  justify-content: flex-end;
}

.reason-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.list-table {
  --el-table-header-bg-color: #f1f5f9;
}

.list-table :deep(th.el-table__cell) {
  font-weight: 600;
  font-size: 13px;
  color: #334155;
}

.list-table :deep(.el-table__cell) {
  padding: 12px 12px;
  vertical-align: top;
}

.list-table :deep(.el-table__row:hover > td) {
  background-color: rgba(6, 182, 212, 0.06) !important;
}

.reason-preview {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #475569;
  max-width: none;
  word-break: break-word;
}
.detail-block {
  margin-top: 12px;
}
.detail-label {
  font-weight: 600;
  margin-bottom: 8px;
  color: #303133;
}
.detail-text {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.65;
  font-size: 14px;
  color: #475569;
  max-height: 280px;
  overflow-y: auto;
  padding: 12px 14px;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.25);
}
.detail-meta {
  margin: 0 0 8px;
  font-size: 13px;
  color: #909399;
}
.op-muted {
  color: #c0c4cc;
  font-size: 13px;
}
.attach-list {
  margin: 0;
  padding-left: 18px;
}
.cal-cell {
  min-height: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.cal-day {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
}
.cal-dots {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  justify-content: center;
  max-width: 100%;
}
.cal-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  vertical-align: middle;
}
.cal-dot--s0 {
  background: #e6a23c;
}
.cal-dot--s1 {
  background: #67c23a;
}
.cal-dot--s2 {
  background: #f56c6c;
}
.cal-dot--s3 {
  background: #909399;
}
.cal-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 12px;
  font-size: 13px;
  color: #606266;
}
.cal-legend .cal-dot {
  margin-right: 6px;
}
.panel :deep(.el-calendar-table .el-calendar-day) {
  height: 72px;
  vertical-align: top;
}
.panel :deep(.el-calendar) {
  --el-calendar-border: rgba(148, 163, 184, 0.25);
  border-radius: 12px;
  overflow: hidden;
}
.panel :deep(.el-calendar__header) {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}
.panel :deep(.el-button) {
  border-radius: 10px;
}

.bal-desc {
  max-width: 420px;
}
.bal-refresh {
  margin-top: 16px;
}

.profile-form {
  max-width: 440px;
}
.avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

@media (max-width: 600px) {
  .emp-home.page {
    padding-left: 0;
    padding-right: 0;
  }
  .emp-surface {
    padding: 10px 10px 14px;
    border-radius: 14px;
  }
  .emp-tabs--pills :deep(.el-tabs__item) {
    padding: 8px 10px !important;
    font-size: 13px;
  }
  .ai-toolbar {
    flex-direction: column;
  }
  .ai-toolbar__btn {
    width: 100%;
  }
  .days-stat__num {
    font-size: 34px;
  }
}
</style>
