<template>
  <div v-loading="loading">
    <el-form :inline="true" class="toolbar">
      <el-form-item label="关键词">
        <el-input
          v-model="keyword"
          clearable
          placeholder="登录名、动作、详情、IP"
          style="width:220px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </el-form-item>
    </el-form>
    <el-table :data="list.records" border size="small">
      <el-table-column prop="id" label="ID" width="72" />
      <el-table-column prop="createdAt" label="时间" width="168" />
      <el-table-column prop="username" label="操作人" width="100" />
      <el-table-column prop="action" label="动作" width="120" />
      <el-table-column prop="resourceType" label="资源" width="100" />
      <el-table-column prop="resourceId" label="资源ID" width="88" />
      <el-table-column prop="detail" label="摘要" min-width="200" show-overflow-tooltip />
      <el-table-column prop="ip" label="IP" width="130" />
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
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { listAuditLogs } from '../../api/auditLog'

const loading = ref(false)
const keyword = ref('')
const list = reactive({ records: [], total: 0, page: 1, size: 10 })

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
    const res = await listAuditLogs(params)
    if (res.code !== 200 || !res.data) return
    const p = res.data
    list.records = p.records
    list.total = p.total
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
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
