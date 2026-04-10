<template>
  <div v-loading="loading">
    <el-form :inline="true" class="toolbar">
      <el-form-item label="关键词">
        <el-input
          v-model="keyword"
          clearable
          placeholder="申请人、类型、理由"
          style="width:240px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetSearch">重置</el-button>
        <el-button type="success" plain :loading="exportLoading" @click="doExport">导出 Excel（待审批）</el-button>
      </el-form-item>
    </el-form>
    <el-table :data="list.records" border>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="applicantName" label="申请人" width="100" />
      <el-table-column prop="leaveType" label="类型" width="80" />
      <el-table-column prop="startDate" label="开始" width="110" />
      <el-table-column prop="endDate" label="结束" width="110" />
      <el-table-column prop="days" label="天数" width="70" />
      <el-table-column prop="reason" label="理由" show-overflow-tooltip />
      <el-table-column prop="createdAt" label="申请时间" width="170" />
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openDetail(row)">详情</el-button>
          <el-button size="small" type="success" @click="openApprove(row)">同意</el-button>
          <el-button size="small" type="danger" @click="openReject(row)">驳回</el-button>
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

    <el-dialog v-model="detailVisible" title="申请详情" width="600px" destroy-on-close>
      <template v-if="detailData">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="申请人">{{ detailData.applicantName }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ detailData.leaveType }}</el-descriptions-item>
          <el-descriptions-item label="起止">{{ detailData.startDate }} 至 {{ detailData.endDate }}</el-descriptions-item>
          <el-descriptions-item label="天数">{{ detailData.days }}</el-descriptions-item>
          <el-descriptions-item label="申请时间">{{ formatDt(detailData.createdAt) }}</el-descriptions-item>
        </el-descriptions>
        <div class="detail-block">
          <div class="detail-label">事由</div>
          <div class="detail-text">{{ detailData.reason }}</div>
        </div>
        <div v-if="detailData.attachments && detailData.attachments.length" class="detail-block">
          <div class="detail-label">附件（审批前请查阅）</div>
          <ul class="attach-list">
            <li v-for="a in detailData.attachments" :key="a.id">
              <el-button type="primary" link @click="downloadAtt(detailData.id, a)">{{ a.originalName }}</el-button>
            </li>
          </ul>
        </div>
        <el-empty v-else description="暂无附件" :image-size="64" />
      </template>
    </el-dialog>

    <el-dialog v-model="showApprove" title="同意请假" width="600px" destroy-on-close>
      <div v-if="approvalDetail" class="approval-preview">
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="申请人">{{ approvalDetail.applicantName }}</el-descriptions-item>
          <el-descriptions-item label="类型 / 日期">{{ approvalDetail.leaveType }} · {{ approvalDetail.startDate }}～{{ approvalDetail.endDate }} · {{ approvalDetail.days }} 天</el-descriptions-item>
        </el-descriptions>
        <div class="detail-block">
          <div class="detail-label">事由</div>
          <div class="detail-text">{{ approvalDetail.reason }}</div>
        </div>
        <div v-if="approvalDetail.attachments && approvalDetail.attachments.length" class="detail-block">
          <div class="detail-label">附件</div>
          <ul class="attach-list">
            <li v-for="a in approvalDetail.attachments" :key="a.id">
              <el-button type="primary" link @click="downloadAtt(approvalDetail.id, a)">{{ a.originalName }}</el-button>
            </li>
          </ul>
        </div>
        <p v-else class="hint-muted">本单未上传附件，请结合事由判断。</p>
      </div>
      <el-divider content-position="left">审批意见</el-divider>
      <el-input v-model="approveOpinion" type="textarea" :rows="3" placeholder="审批意见（可选）" />
      <template #footer>
        <el-button @click="showApprove = false">取消</el-button>
        <el-button type="primary" @click="doApprove">确认同意</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showReject" title="驳回申请" width="600px" destroy-on-close>
      <div v-if="approvalDetail" class="approval-preview">
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="申请人">{{ approvalDetail.applicantName }}</el-descriptions-item>
          <el-descriptions-item label="类型 / 日期">{{ approvalDetail.leaveType }} · {{ approvalDetail.startDate }}～{{ approvalDetail.endDate }} · {{ approvalDetail.days }} 天</el-descriptions-item>
        </el-descriptions>
        <div class="detail-block">
          <div class="detail-label">事由</div>
          <div class="detail-text">{{ approvalDetail.reason }}</div>
        </div>
        <div v-if="approvalDetail.attachments && approvalDetail.attachments.length" class="detail-block">
          <div class="detail-label">附件</div>
          <ul class="attach-list">
            <li v-for="a in approvalDetail.attachments" :key="a.id">
              <el-button type="primary" link @click="downloadAtt(approvalDetail.id, a)">{{ a.originalName }}</el-button>
            </li>
          </ul>
        </div>
      </div>
      <el-divider content-position="left">驳回说明</el-divider>
      <el-input v-model="rejectDraft" type="textarea" :rows="2" placeholder="简要驳回理由" />
      <el-button style="margin-top:8px" @click="polish" :loading="aiLoading">AI 润色</el-button>
      <el-input v-model="rejectOpinion" type="textarea" :rows="4" placeholder="正式审批意见" style="margin-top:12px" />
      <template #footer>
        <el-button @click="showReject = false">取消</el-button>
        <el-button type="danger" @click="doReject">确认驳回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { listPending, approve, reject, getApplication, downloadLeaveAttachmentFile } from '../../api/leave'
import { polishApprovalOpinion } from '../../api/ai'
import { downloadLeaveApplicationsExcel } from '../../api/export'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const exportLoading = ref(false)
const keyword = ref('')
const list = reactive({ records: [], total: 0, page: 1, size: 10 })

const showApprove = ref(false)
const showReject = ref(false)
const current = ref(null)
const approveOpinion = ref('')
const rejectDraft = ref('')
const rejectOpinion = ref('')
const aiLoading = ref(false)

const detailVisible = ref(false)
const detailData = ref(null)
/** 同意/驳回弹窗内展示的完整单（含附件） */
const approvalDetail = ref(null)

function search() {
  list.page = 1
  load()
}

function resetSearch() {
  keyword.value = ''
  list.page = 1
  load()
}

function onSizeChange() {
  list.page = 1
  load()
}

/** 导出当前筛选下、状态为待审批的申请（扩展：操作写入审计日志） */
async function doExport() {
  exportLoading.value = true
  try {
    const params = { status: 0 }
    if (keyword.value && keyword.value.trim()) params.keyword = keyword.value.trim()
    await downloadLeaveApplicationsExcel(params)
  } finally {
    exportLoading.value = false
  }
}

async function load() {
  loading.value = true
  try {
    const params = { page: list.page, size: list.size }
    if (keyword.value && keyword.value.trim()) {
      params.keyword = keyword.value.trim()
    }
    const res = await listPending(params)
    if (res.code !== 200 || !res.data) return
    const p = res.data
    list.records = p.records
    list.total = p.total
  } finally {
    loading.value = false
  }
}

async function openDetail(row) {
  detailData.value = null
  const res = await getApplication(row.id)
  if (res.code !== 200 || !res.data) return
  detailData.value = res.data
  detailVisible.value = true
}

async function openApprove(row) {
  current.value = row
  approvalDetail.value = null
  approveOpinion.value = '同意请假。'
  const res = await getApplication(row.id)
  if (res.code === 200 && res.data) {
    approvalDetail.value = res.data
  }
  showApprove.value = true
}

async function openReject(row) {
  current.value = row
  approvalDetail.value = null
  rejectDraft.value = ''
  rejectOpinion.value = ''
  const res = await getApplication(row.id)
  if (res.code === 200 && res.data) {
    approvalDetail.value = res.data
  }
  showReject.value = true
}

function downloadAtt(leaveId, att) {
  void downloadLeaveAttachmentFile(leaveId, att.id, att.originalName)
}

function formatDt(v) {
  if (v == null || v === '') return '—'
  return String(v).replace('T', ' ').slice(0, 19)
}

async function polish() {
  aiLoading.value = true
  try {
    const res = await polishApprovalOpinion({ draft: rejectDraft.value || '不予批准', tone: '委婉正式' })
    if (res.code !== 200 || !res.data) return
    rejectOpinion.value = res.data.text
  } finally {
    aiLoading.value = false
  }
}

async function doApprove() {
  const res = await approve(current.value.id, { opinion: approveOpinion.value })
  if (res.code !== 200) return
  ElMessage.success('已同意')
  showApprove.value = false
  load()
}

async function doReject() {
  if (!rejectOpinion.value) {
    ElMessage.warning('请填写审批意见')
    return
  }
  const res = await reject(current.value.id, { opinion: rejectOpinion.value })
  if (res.code !== 200) return
  ElMessage.success('已驳回')
  showReject.value = false
  load()
}

onMounted(load)
</script>

<style scoped>
.toolbar {
  margin-bottom: 12px;
}
.pager {
  margin-top: 16px;
  justify-content: center;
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
  padding: 10px 12px;
  background: #f8fafc;
  border-radius: 8px;
}
.attach-list {
  margin: 0;
  padding-left: 18px;
}
.approval-preview {
  margin-bottom: 8px;
}
.hint-muted {
  margin: 8px 0 0;
  font-size: 13px;
  color: #909399;
}
</style>
