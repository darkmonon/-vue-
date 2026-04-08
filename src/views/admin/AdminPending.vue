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
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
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

    <el-dialog v-model="showApprove" title="同意请假" width="480px">
      <el-input v-model="approveOpinion" type="textarea" :rows="3" placeholder="审批意见（可选）" />
      <template #footer>
        <el-button @click="showApprove = false">取消</el-button>
        <el-button type="primary" @click="doApprove">确认同意</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showReject" title="驳回申请" width="520px">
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
import { listPending, approve, reject } from '../../api/leave'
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

function openApprove(row) {
  current.value = row
  approveOpinion.value = '同意请假。'
  showApprove.value = true
}

function openReject(row) {
  current.value = row
  rejectDraft.value = ''
  rejectOpinion.value = ''
  showReject.value = true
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
</style>
