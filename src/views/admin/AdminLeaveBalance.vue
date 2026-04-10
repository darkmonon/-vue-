<template>
  <div class="admin-page" v-loading="loading">
    <header class="admin-page__intro">
      <h1 class="admin-page__title">年假管理</h1>
      <p class="admin-page__desc">
        维护每位员工的年假总额；剩余天数 = 总额 − 已用（已用随「年假」审批通过累加）。
      </p>
    </header>

    <el-card class="data-card" shadow="never">
      <div class="toolbar-row">
        <el-form :inline="true" class="toolbar-form" @submit.prevent="search">
          <el-form-item label="关键词">
            <el-input
              v-model="keyword"
              clearable
              placeholder="姓名、登录名"
              class="toolbar-input"
              @keyup.enter="search"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="search">查询</el-button>
            <el-button @click="resetSearch">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div class="table-wrap">
        <el-table
          :data="list.records"
          stripe
          border
          class="data-table"
          style="width: 100%"
          empty-text="暂无数据"
        >
          <el-table-column type="index" label="#" width="56" align="center" />
          <el-table-column prop="userId" label="用户ID" min-width="88" />
          <el-table-column prop="username" label="登录名" min-width="120" show-overflow-tooltip />
          <el-table-column prop="name" label="姓名" min-width="100" />
          <el-table-column prop="annualLeaveTotal" label="年假总额(天)" min-width="120" align="right" />
          <el-table-column prop="annualLeaveUsed" label="已用(天)" min-width="100" align="right">
            <template #default="{ row }">
              <span class="num-used">{{ row.annualLeaveUsed }}</span>
            </template>
          </el-table-column>
          <el-table-column label="剩余(天)" min-width="110" align="center">
            <template #default="{ row }">
              <el-tag :type="remainingTagType(row.remaining)" effect="light" round size="small">
                {{ row.remaining }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="openEdit(row)">修改年假</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="pager-wrap">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="list.total"
          v-model:current-page="list.page"
          v-model:page-size="list.size"
          :page-sizes="[10, 20, 50]"
          @current-change="load"
          @size-change="onSizeChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" title="调整年假总额" width="440px" class="edit-dialog" @closed="onDialogClosed">
      <el-form label-width="120px">
        <el-form-item label="员工">
          {{ editRow?.name }}（{{ editRow?.username }}）
        </el-form-item>
        <el-form-item label="当前已用">
          {{ editRow?.annualLeaveUsed }} 天
        </el-form-item>
        <el-form-item label="新年假总额" required>
          <el-input-number v-model="newTotal" :min="minTotal" :step="0.5" :precision="1" style="width: 100%" />
        </el-form-item>
        <p class="form-tip">总额不能小于已用天数；员工在「假期余额」中看到的剩余将随之更新。</p>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { adminListLeaveBalances, adminUpdateAnnualTotal } from '../../api/balance'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const keyword = ref('')
const list = reactive({ records: [], total: 0, page: 1, size: 10 })

const dialogVisible = ref(false)
const editRow = ref(null)
const newTotal = ref(5)
const saving = ref(false)

const minTotal = computed(() => {
  const u = editRow.value?.annualLeaveUsed
  return u != null ? Number(u) : 0
})

/** 剩余天数标签颜色：0 危险、偏低警告、充足成功 */
function remainingTagType(remaining) {
  const r = Number(remaining)
  if (r <= 0) {
    return 'danger'
  }
  if (r <= 2) {
    return 'warning'
  }
  return 'success'
}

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

async function load() {
  loading.value = true
  try {
    const params = { page: list.page, size: list.size }
    if (keyword.value && keyword.value.trim()) {
      params.keyword = keyword.value.trim()
    }
    const res = await adminListLeaveBalances(params)
    if (res.code !== 200 || !res.data) {
      return
    }
    const p = res.data
    list.records = p.records
    list.total = p.total
  } finally {
    loading.value = false
  }
}

function openEdit(row) {
  editRow.value = row
  newTotal.value = Number(row.annualLeaveTotal)
  dialogVisible.value = true
}

function onDialogClosed() {
  editRow.value = null
}

async function save() {
  if (editRow.value == null) {
    return
  }
  if (newTotal.value == null || Number(newTotal.value) < minTotal.value) {
    ElMessage.warning(`年假总额须至少为已用天数 ${minTotal.value} 天`)
    return
  }
  saving.value = true
  try {
    const res = await adminUpdateAnnualTotal(editRow.value.userId, {
      annualLeaveTotal: newTotal.value
    })
    if (res.code !== 200) {
      return
    }
    ElMessage.success('已更新')
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

load()
</script>

<style scoped>
.admin-page {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.admin-page__intro {
  margin-bottom: 20px;
}

.admin-page__title {
  margin: 0 0 8px;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #0f172a;
}

.admin-page__desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
  max-width: 720px;
}

.data-card {
  border-radius: 16px !important;
  border: 1px solid rgba(148, 163, 184, 0.35) !important;
  background: rgba(255, 255, 255, 0.95) !important;
  box-shadow: 0 4px 24px rgba(15, 23, 42, 0.06) !important;
}

.data-card :deep(.el-card__body) {
  padding: 20px 22px 18px !important;
}

.toolbar-row {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}

.toolbar-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}

.toolbar-form :deep(.el-form-item) {
  margin-bottom: 0;
  margin-right: 12px;
}

.toolbar-input {
  width: min(260px, 100%);
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.data-table {
  --el-table-header-bg-color: #f8fafc;
}

.data-table :deep(th.el-table__cell) {
  font-weight: 600;
  color: #334155;
  font-size: 13px;
}

.data-table :deep(.el-table__row:hover > td) {
  background-color: rgba(6, 182, 212, 0.06) !important;
}

.num-used {
  font-variant-numeric: tabular-nums;
  color: #475569;
}

.pager-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
  padding-top: 4px;
}

.form-tip {
  margin: 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}
</style>
