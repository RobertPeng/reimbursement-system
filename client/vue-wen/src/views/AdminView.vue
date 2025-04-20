<template>
  <div class="admin-container">
    <AppHeader />
    
    <div class="content">
      <div class="page-header">
        <h1>系统管理</h1>
      </div>
      
      <div class="admin-tabs">
        <div 
          :class="['tab', { active: activeTab === 'users' }]" 
          @click="activeTab = 'users'"
        >
          用户管理
        </div>
        <div 
          :class="['tab', { active: activeTab === 'reports' }]" 
          @click="activeTab = 'reports'"
        >
          报表统计
        </div>
      </div>
      
      <div v-if="loading" class="loading">
        加载中...
      </div>
      
      <div v-else>
        <!-- 用户管理 -->
        <div v-if="activeTab === 'users'" class="users-panel">
          <div class="panel-toolbar">
            <button class="add-user-btn" @click="showAddUserForm = true">
              添加用户
            </button>
          </div>
          
          <table class="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>用户名</th>
                <th>姓名</th>
                <th>邮箱</th>
                <th>部门</th>
                <th>角色</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user.id">
                <td>{{ user.id }}</td>
                <td>{{ user.username }}</td>
                <td>{{ user.full_name }}</td>
                <td>{{ user.email }}</td>
                <td>{{ user.department || '-' }}</td>
                <td>{{ getRoleText(user.role) }}</td>
                <td class="actions">
                  <button class="edit-btn">编辑</button>
                  <button class="delete-btn">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
          
          <!-- 添加用户对话框 -->
          <div v-if="showAddUserForm" class="modal-overlay">
            <div class="modal-dialog">
              <div class="modal-header">
                <h3>添加新用户</h3>
                <button class="close-btn" @click="showAddUserForm = false">×</button>
              </div>
              <div class="modal-body">
                <form @submit.prevent="addUser">
                  <div class="form-group">
                    <label for="username">用户名 <span class="required">*</span></label>
                    <input 
                      type="text" 
                      id="username" 
                      v-model="newUser.username" 
                      required
                    />
                  </div>
                  
                  <div class="form-group">
                    <label for="password">密码 <span class="required">*</span></label>
                    <input 
                      type="password" 
                      id="password" 
                      v-model="newUser.password" 
                      required
                    />
                  </div>
                  
                  <div class="form-group">
                    <label for="fullName">姓名 <span class="required">*</span></label>
                    <input 
                      type="text" 
                      id="fullName" 
                      v-model="newUser.full_name" 
                      required
                    />
                  </div>
                  
                  <div class="form-group">
                    <label for="email">邮箱 <span class="required">*</span></label>
                    <input 
                      type="email" 
                      id="email" 
                      v-model="newUser.email" 
                      required
                    />
                  </div>
                  
                  <div class="form-group">
                    <label for="department">部门</label>
                    <input 
                      type="text" 
                      id="department" 
                      v-model="newUser.department" 
                    />
                  </div>
                  
                  <div class="form-group">
                    <label for="role">角色 <span class="required">*</span></label>
                    <select id="role" v-model="newUser.role" required>
                      <option value="">请选择</option>
                      <option value="admin">管理员</option>
                      <option value="manager">经理</option>
                      <option value="employee">员工</option>
                    </select>
                  </div>
                  
                  <div class="form-actions">
                    <button type="button" class="cancel-btn" @click="showAddUserForm = false">
                      取消
                    </button>
                    <button type="submit" class="submit-btn" :disabled="isSubmitting">
                      {{ isSubmitting ? '保存中...' : '保存' }}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 报表统计 -->
        <div v-else-if="activeTab === 'reports'" class="reports-panel">
          <div class="stats-cards">
            <div class="stat-card">
              <h3>本月报销总额</h3>
              <div class="stat-number">¥{{ formatAmount(statistics.monthlyTotal) }}</div>
            </div>
            
            <div class="stat-card">
              <h3>待审批报销单</h3>
              <div class="stat-number">{{ statistics.pendingCount }}</div>
            </div>
            
            <div class="stat-card">
              <h3>已支付报销单</h3>
              <div class="stat-number">{{ statistics.paidCount }}</div>
            </div>
          </div>
          
          <div class="chart-container">
            <h3>部门报销统计</h3>
            <div class="placeholder-chart">
              图表展示区域（实际项目中可使用ECharts等图表库）
            </div>
          </div>
          
          <div class="export-section">
            <h3>数据导出</h3>
            <div class="export-actions">
              <button class="export-btn">导出Excel</button>
              <button class="export-btn">导出PDF</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const activeTab = ref('users')
const loading = ref(true)
const users = ref([])
const showAddUserForm = ref(false)
const isSubmitting = ref(false)

// 新用户表单数据
const newUser = ref({
  username: '',
  password: '',
  full_name: '',
  email: '',
  department: '',
  role: ''
})

// 报表统计数据
const statistics = ref({
  monthlyTotal: 0,
  pendingCount: 0,
  paidCount: 0
})

// 初始化数据
onMounted(async () => {
  try {
    // 获取用户列表
    const response = await axios.get('http://localhost:3000/api/users')
    users.value = response.data
    
    // 假设这里获取统计数据
    // 在真实项目中应该从后端API获取
    getStatistics()
  } catch (error) {
    console.error('加载管理员数据失败:', error)
  } finally {
    loading.value = false
  }
})

// 模拟获取统计数据
const getStatistics = async () => {
  // 在真实项目中应该从后端API获取
  statistics.value = {
    monthlyTotal: 12500.50,
    pendingCount: 5,
    paidCount: 28
  }
}

// 添加用户
const addUser = async () => {
  try {
    isSubmitting.value = true
    
    // 这里应该实现添加用户的API调用
    // 目前先模拟
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 添加到本地数据
    const newId = users.value.length > 0 ? Math.max(...users.value.map(u => u.id)) + 1 : 1
    users.value.push({
      id: newId,
      ...newUser.value
    })
    
    // 重置表单
    newUser.value = {
      username: '',
      password: '',
      full_name: '',
      email: '',
      department: '',
      role: ''
    }
    
    showAddUserForm.value = false
    alert('用户添加成功')
  } catch (error) {
    console.error('添加用户失败:', error)
    alert('添加用户失败: ' + (error.response?.data?.message || '未知错误'))
  } finally {
    isSubmitting.value = false
  }
}

// 获取角色文本
const getRoleText = (role) => {
  const roleMap = {
    'admin': '管理员',
    'manager': '经理',
    'employee': '员工'
  }
  return roleMap[role] || role
}

// 格式化金额
const formatAmount = (amount) => {
  return amount.toFixed(2)
}
</script>

<style scoped>
.admin-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.page-header {
  margin-bottom: 2rem;
}

h1 {
  margin: 0;
  color: #333;
}

.admin-tabs {
  display: flex;
  margin-bottom: 2rem;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.tab {
  padding: 1rem 2rem;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s;
}

.tab:hover {
  background-color: #f5f5f5;
}

.tab.active {
  background-color: #1867c0;
  color: white;
}

.loading {
  padding: 3rem;
  text-align: center;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.panel-toolbar {
  margin-bottom: 1rem;
  display: flex;
  justify-content: flex-end;
}

.add-user-btn {
  padding: 0.5rem 1rem;
  background-color: #1867c0;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s;
}

.add-user-btn:hover {
  background-color: #0d47a1;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

th, td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

th {
  font-weight: 600;
  color: #555;
  background-color: #f9f9f9;
}

.actions {
  display: flex;
  gap: 0.5rem;
}

.edit-btn, .delete-btn {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
  border: none;
  transition: background-color 0.2s;
}

.edit-btn {
  background-color: #e3f2fd;
  color: #1867c0;
}

.edit-btn:hover {
  background-color: #bbdefb;
}

.delete-btn {
  background-color: #ffebee;
  color: #c62828;
}

.delete-btn:hover {
  background-color: #ffcdd2;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal-dialog {
  background-color: white;
  border-radius: 8px;
  width: 500px;
  max-width: 90%;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #666;
  padding: 0;
}

.modal-body {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.required {
  color: #f44336;
}

input, select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

input:focus, select:focus {
  outline: none;
  border-color: #1867c0;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
}

.cancel-btn, .submit-btn {
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  font-weight: 500;
  cursor: pointer;
  font-size: 1rem;
}

.cancel-btn {
  background-color: #f5f5f5;
  color: #333;
  border: 1px solid #ddd;
}

.cancel-btn:hover {
  background-color: #e0e0e0;
}

.submit-btn {
  background-color: #1867c0;
  color: white;
  border: none;
}

.submit-btn:hover {
  background-color: #0d47a1;
}

.submit-btn:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #1867c0;
  margin-top: 1rem;
}

.chart-container {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  margin-bottom: 2rem;
}

.placeholder-chart {
  height: 300px;
  background-color: #f9f9f9;
  border: 1px dashed #ddd;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  margin-top: 1rem;
}

.export-section {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
}

.export-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.export-btn {
  padding: 0.75rem 1.5rem;
  background-color: #1867c0;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s;
}

.export-btn:hover {
  background-color: #0d47a1;
}

@media (max-width: 768px) {
  .admin-tabs {
    flex-direction: column;
  }
}
</style> 