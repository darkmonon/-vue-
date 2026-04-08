<template>
  <div v-loading="loading">
    <el-form :inline="true" class="toolbar">
      <el-form-item label="关键词">
        <el-input
          v-model="keyword"
          clearable
          placeholder="登录名、姓名、邮箱、手机"
          style="width:240px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetSearch">重置</el-button>
        <el-button type="success" @click="openCreate">新建用户</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="list.records" border>
      <el-table-column prop="id" label="用户ID" width="90" />
      <el-table-column prop="username" label="登录名" width="130" />
      <el-table-column prop="name" label="姓名" width="100" />
      <el-table-column prop="email" label="邮箱" min-width="160" show-overflow-tooltip />
      <el-table-column prop="phone" label="手机" width="120" />
      <el-table-column label="注册时间" width="170">
        <template #default="{ row }">
          {{ formatTime(row.createdAt) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          <el-button type="warning" link @click="confirmReset(row)">重置密码</el-button>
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

    <el-dialog v-model="createVisible" title="新建员工" width="460px" @closed="onCreateClosed">
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="88px">
        <el-form-item label="登录名" prop="username">
          <el-input v-model="createForm.username" maxlength="50" show-word-limit placeholder="3–50 字符" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="createForm.password" type="password" maxlength="50" show-password placeholder="至少 6 位" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="createForm.name" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="createForm.email" placeholder="选填" />
        </el-form-item>
        <el-form-item label="手机" prop="phone">
          <el-input v-model="createForm.phone" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="createSaving" @click="submitCreate">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editVisible" title="编辑员工" width="460px" @closed="onEditClosed">
      <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-width="88px">
        <el-form-item label="登录名">
          <span>{{ editRow?.username }}</span>
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="editForm.name" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="editForm.email" placeholder="选填" />
        </el-form-item>
        <el-form-item label="手机" prop="phone">
          <el-input v-model="editForm.phone" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editSaving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import {
  adminListUsers,
  adminCreateUser,
  adminUpdateUser,
  adminResetUserPassword
} from '../../api/adminUsers'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const keyword = ref('')
const list = reactive({ records: [], total: 0, page: 1, size: 10 })

const createVisible = ref(false)
const createSaving = ref(false)
const createFormRef = ref(null)
const createForm = reactive({
  username: '',
  password: '',
  name: '',
  email: '',
  phone: ''
})
const createRules = {
  username: [{ required: true, message: '请输入登录名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }]
}

const editVisible = ref(false)
const editSaving = ref(false)
const editFormRef = ref(null)
const editRow = ref(null)
const editForm = reactive({
  name: '',
  email: '',
  phone: ''
})
const editRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }]
}

function formatTime(v) {
  if (v == null || v === '') return '—'
  const s = String(v).replace('T', ' ')
  return s.length > 19 ? s.slice(0, 19) : s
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
    if (keyword.value && keyword.value.trim()) params.keyword = keyword.value.trim()
    const res = await adminListUsers(params)
    if (res.code !== 200 || !res.data) return
    const p = res.data
    list.records = p.records || []
    list.total = p.total
  } finally {
    loading.value = false
  }
}

function openCreate() {
  createForm.username = ''
  createForm.password = ''
  createForm.name = ''
  createForm.email = ''
  createForm.phone = ''
  createVisible.value = true
}

function onCreateClosed() {
  createFormRef.value?.resetFields?.()
}

async function submitCreate() {
  await createFormRef.value?.validate?.().catch(() => Promise.reject())
  if (createForm.username.length < 3) {
    ElMessage.warning('登录名至少 3 个字符')
    return
  }
  if (createForm.password.length < 6) {
    ElMessage.warning('密码至少 6 位')
    return
  }
  createSaving.value = true
  try {
    const body = {
      username: createForm.username.trim(),
      password: createForm.password,
      name: createForm.name.trim(),
      email: createForm.email?.trim() || undefined,
      phone: createForm.phone?.trim() || undefined
    }
    const res = await adminCreateUser(body)
    if (res.code !== 200) return
    ElMessage.success('创建成功')
    createVisible.value = false
    await load()
  } finally {
    createSaving.value = false
  }
}

function openEdit(row) {
  editRow.value = row
  editForm.name = row.name || ''
  editForm.email = row.email || ''
  editForm.phone = row.phone || ''
  editVisible.value = true
}

function onEditClosed() {
  editRow.value = null
  editFormRef.value?.resetFields?.()
}

async function submitEdit() {
  await editFormRef.value?.validate?.().catch(() => Promise.reject())
  const id = editRow.value?.id
  if (id == null) return
  editSaving.value = true
  try {
    const body = {
      name: editForm.name.trim(),
      email: (editForm.email ?? '').trim(),
      phone: (editForm.phone ?? '').trim()
    }
    const res = await adminUpdateUser(id, body)
    if (res.code !== 200) return
    ElMessage.success('已保存')
    editVisible.value = false
    await load()
  } finally {
    editSaving.value = false
  }
}

function confirmReset(row) {
  ElMessageBox.confirm(
    `将用户「${row.name}」（${row.username}）的密码重置为 123456，是否继续？`,
    '重置密码',
    { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' }
  )
    .then(() => doReset(row.id))
    .catch(() => {})
}

async function doReset(id) {
  const res = await adminResetUserPassword(id)
  if (res.code !== 200) return
  ElMessage.success('密码已重置为 123456')
}

load()
</script>

<style scoped>
.toolbar {
  margin-bottom: 12px;
}
.pager {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
