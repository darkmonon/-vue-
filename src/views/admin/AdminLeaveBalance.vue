<template>
  <div v-loading="loading">
    <el-form :inline="true" class="toolbar">
      <el-form-item label="关键词">
        <el-input
          v-model="keyword"
          clearable
          placeholder="姓名、登录名"
          style="width:220px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="list.records" border>
      <el-table-column prop="userId" label="用户ID" width="90" />
      <el-table-column prop="username" label="登录名" width="120" />
      <el-table-column prop="name" label="姓名" width="100" />
      <el-table-column prop="annualLeaveTotal" label="年假总额(天)" width="120" />
      <el-table-column prop="annualLeaveUsed" label="已用(天)" width="100" />
      <el-table-column prop="remaining" label="剩余(天)" width="100" />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">修改年假</el-button>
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

    <el-dialog v-model="dialogVisible" title="调整年假总额" width="420px" @closed="onDialogClosed">
      <el-form label-width="120px">
        <el-form-item label="员工">
          {{ editRow?.name }}（{{ editRow?.username }}）
        </el-form-item>
        <el-form-item label="当前已用">
          {{ editRow?.annualLeaveUsed }} 天
        </el-form-item>
        <el-form-item label="新年假总额" required>
          <el-input-number v-model="newTotal" :min="minTotal" :step="0.5" :precision="1" style="width:100%" />
        </el-form-item>
        <p class="tip">总额不能小于已用天数；员工在「假期余额」中看到的剩余将随之更新。</p>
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
    if (keyword.value && keyword.value.trim()) params.keyword = keyword.value.trim()
    const res = await adminListLeaveBalances(params)
    if (res.code !== 200 || !res.data) return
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
  if (editRow.value == null) return
  if (newTotal.value == null || Number(newTotal.value) < minTotal.value) {
    ElMessage.warning(`年假总额须至少为已用天数 ${minTotal.value} 天`)
    return
  }
  saving.value = true
  try {
    const res = await adminUpdateAnnualTotal(editRow.value.userId, {
      annualLeaveTotal: newTotal.value
    })
    if (res.code !== 200) return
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
.toolbar {
  margin-bottom: 12px;
}
.pager {
  margin-top: 16px;
  justify-content: center;
}
.tip {
  margin: 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
