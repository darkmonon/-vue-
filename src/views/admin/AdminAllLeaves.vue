<template>
  <div v-loading="loading">
    <el-form :inline="true" class="toolbar">
      <el-form-item label="状态">
        <el-select v-model="filters.status" clearable placeholder="全部" style="width:130px">
          <el-option :value="0" label="待审批" />
          <el-option :value="1" label="已同意" />
          <el-option :value="2" label="已驳回" />
          <el-option :value="3" label="已撤销" />
        </el-select>
      </el-form-item>
      <el-form-item label="申请时间">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始"
          end-placeholder="结束"
          value-format="YYYY-MM-DD"
          style="width:260px"
        />
      </el-form-item>
      <el-form-item label="关键词">
        <el-input
          v-model="filters.keyword"
          clearable
          placeholder="申请人、类型、理由"
          style="width:200px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="reset">重置</el-button>
        <el-button type="success" plain :loading="exportLoading" @click="doExport">导出 Excel</el-button>
      </el-form-item>
    </el-form>
    <p class="tip">查询已审批结束的记录：将状态选为「已同意」或「已驳回」，或留空查看全部含历史记录。</p>
    <el-table :data="list.records" border>
      <el-table-column prop="id" label="ID" width="72" />
      <el-table-column prop="applicantName" label="申请人" width="100" />
      <el-table-column prop="leaveType" label="类型" width="90" />
      <el-table-column prop="startDate" label="开始" width="118" />
      <el-table-column prop="endDate" label="结束" width="118" />
      <el-table-column prop="days" label="天数" width="72" />
      <el-table-column prop="status" label="状态" width="90">
        <template #default="{ row }">{{ statusText(row.status) }}</template>
      </el-table-column>
      <el-table-column label="理由摘要" min-width="160">
        <template #default="{ row }">
          <span class="reason-preview">{{ reasonPreview(row.reason) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="申请时间" width="168">
        <template #default="{ row }">{{ formatDt(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openDetail(row)">详情</el-button>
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
      @current-change="load"
      @size-change="onSizeChange"
    />

    <el-dialog v-model="detailVisible" title="请假详情" width="560px" destroy-on-close>
      <template v-if="detail">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="申请人">{{ detail.applicantName }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ detail.leaveType }}</el-descriptions-item>
          <el-descriptions-item label="起止">{{ detail.startDate }} 至 {{ detail.endDate }}</el-descriptions-item>
          <el-descriptions-item label="天数">{{ detail.days }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ statusText(detail.status) }}</el-descriptions-item>
          <el-descriptions-item label="申请时间">{{ formatDt(detail.createdAt) }}</el-descriptions-item>
        </el-descriptions>
        <div class="detail-block">
          <div class="detail-label">请假理由</div>
          <div class="detail-text">{{ detail.reason }}</div>
        </div>
        <div v-if="detail.status !== 0 && detail.status !== 3" class="detail-block">
          <div class="detail-label">审批信息</div>
          <p class="detail-meta">审批人：{{ detail.approverName || '—' }}</p>
          <div class="detail-text">{{ detail.approvalOpinion || '（无）' }}</div>
        </div>
        <div v-if="detail.attachments && detail.attachments.length" class="detail-block">
          <div class="detail-label">附件</div>
          <ul class="attach-list">
            <li v-for="a in detail.attachments" :key="a.id">
              <el-button type="primary" link @click="downloadAtt(a)">{{ a.originalName }}</el-button>
            </li>
          </ul>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { listAdminLeaveApplications } from '../../api/adminLeave'
import { downloadLeaveApplicationsExcel } from '../../api/export'
import { getApplication, downloadLeaveAttachmentFile } from '../../api/leave'

const loading = ref(false)
const exportLoading = ref(false)
const dateRange = ref(null)
const filters = reactive({
  status: null,
  keyword: ''
})
const list = reactive({ records: [], total: 0, page: 1, size: 10 })

const detailVisible = ref(false)
const detail = ref(null)

function statusText(s) {
  if (s === 0) return '待审批'
  if (s === 1) return '已同意'
  if (s === 2) return '已驳回'
  if (s === 3) return '已撤销'
  return ''
}

function formatDt(v) {
  if (v == null || v === '') return '—'
  return String(v).replace('T', ' ').slice(0, 19)
}

function reasonPreview(text) {
  if (!text) return '—'
  const t = text.trim()
  if (t.length <= 48) return t
  return t.slice(0, 48) + '…'
}

function search() {
  list.page = 1
  load()
}

function reset() {
  filters.status = null
  filters.keyword = ''
  dateRange.value = null
  list.page = 1
  load()
}

function onSizeChange() {
  list.page = 1
  load()
}

async function load() {
  loading.value = true
  try {
    const params = {
      page: list.page,
      size: list.size
    }
    if (filters.status !== null && filters.status !== undefined) {
      params.status = filters.status
    }
    if (filters.keyword && filters.keyword.trim()) params.keyword = filters.keyword.trim()
    if (dateRange.value && dateRange.value.length === 2) {
      params.createdFrom = dateRange.value[0]
      params.createdTo = dateRange.value[1]
    }
    const res = await listAdminLeaveApplications(params)
    if (res.code !== 200 || !res.data) return
    const p = res.data
    list.records = p.records
    list.total = p.total
  } finally {
    loading.value = false
  }
}

async function openDetail(row) {
  detailVisible.value = true
  detail.value = null
  const res = await getApplication(row.id)
  if (res.code === 200 && res.data) {
    detail.value = res.data
  } else {
    detail.value = row
  }
}

function downloadAtt(a) {
  if (!detail.value) return
  void downloadLeaveAttachmentFile(detail.value.id, a.id, a.originalName)
}

async function doExport() {
  exportLoading.value = true
  try {
    const params = {}
    if (filters.status !== null && filters.status !== undefined) {
      params.status = filters.status
    }
    if (filters.keyword && filters.keyword.trim()) params.keyword = filters.keyword.trim()
    if (dateRange.value && dateRange.value.length === 2) {
      params.createdFrom = dateRange.value[0]
      params.createdTo = dateRange.value[1]
    }
    await downloadLeaveApplicationsExcel(params)
  } finally {
    exportLoading.value = false
  }
}

onMounted(() => load())
</script>

<style scoped>
.toolbar {
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.tip {
  margin: 0 0 12px;
  font-size: 13px;
  color: #909399;
}
.pager {
  margin-top: 16px;
  justify-content: flex-end;
}
.reason-preview {
  font-size: 13px;
  color: #606266;
  line-height: 1.4;
}
.detail-block {
  margin-top: 14px;
}
.detail-label {
  font-weight: 600;
  margin-bottom: 8px;
  color: #303133;
}
.detail-text {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.6;
  font-size: 14px;
  color: #606266;
  max-height: 240px;
  overflow-y: auto;
  padding: 10px 12px;
  background: #f8fafc;
  border-radius: 8px;
}
.detail-meta {
  margin: 0 0 8px;
  font-size: 13px;
  color: #909399;
}
.attach-list {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
}
</style>
