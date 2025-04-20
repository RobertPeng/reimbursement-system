<template>
  <div class="profile-container">
    <AppHeader />
    
    <div class="content">
      <div class="page-header">
        <h1>个人资料</h1>
      </div>
      
      <div class="profile-card">
        <div class="profile-header">
          <div class="avatar">{{ getInitials(user.fullName) }}</div>
          <div class="user-details">
            <h2>{{ user.fullName }}</h2>
            <div class="badge">{{ getRoleText(user.role) }}</div>
          </div>
        </div>

        <div class="profile-info">
          <div class="info-group">
            <div class="info-label">用户名</div>
            <div class="info-value">{{ user.username }}</div>
          </div>
          
          <div class="info-group">
            <div class="info-label">邮箱</div>
            <div class="info-value">{{ user.email }}</div>
          </div>
          
          <div class="info-group">
            <div class="info-label">部门</div>
            <div class="info-value">{{ user.department || '未设置' }}</div>
          </div>
        </div>

        <div class="profile-actions">
          <button @click="showChangePasswordForm = true" class="change-password-btn">
            修改密码
          </button>
        </div>
      </div>
      
      <!-- 修改密码表单 -->
      <div v-if="showChangePasswordForm" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3>修改密码</h3>
            <button class="close-btn" @click="showChangePasswordForm = false">×</button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="changePassword">
              <div class="form-group">
                <label for="currentPassword">当前密码</label>
                <input 
                  type="password" 
                  id="currentPassword" 
                  v-model="passwordForm.currentPassword" 
                  required
                />
              </div>
              
              <div class="form-group">
                <label for="newPassword">新密码</label>
                <input 
                  type="password" 
                  id="newPassword" 
                  v-model="passwordForm.newPassword" 
                  required
                />
              </div>
              
              <div class="form-group">
                <label for="confirmPassword">确认新密码</label>
                <input 
                  type="password" 
                  id="confirmPassword" 
                  v-model="passwordForm.confirmPassword" 
                  required
                />
              </div>
              
              <div v-if="passwordError" class="error-message">
                {{ passwordError }}
              </div>
              
              <div class="form-actions">
                <button type="button" class="cancel-btn" @click="showChangePasswordForm = false">
                  取消
                </button>
                <button type="submit" class="submit-btn" :disabled="isSubmitting">
                  {{ isSubmitting ? '提交中...' : '确认修改' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/AppHeader.vue'

const authStore = useAuthStore()
const user = ref(authStore.user)
const showChangePasswordForm = ref(false)
const isSubmitting = ref(false)
const passwordError = ref('')

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 获取姓名首字母
const getInitials = (name) => {
  if (!name) return ''
  return name.charAt(0).toUpperCase()
}

// 获取角色文本
const getRoleText = (role) => {
  const roleMap = {
    'admin': '管理员',
    'manager': '经理',
    'employee': '员工'
  }
  return roleMap[role] || ''
}

// 修改密码 (模拟功能，此处没有真正实现API调用)
const changePassword = async () => {
  // 表单验证
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    passwordError.value = '两次输入的新密码不一致'
    return
  }
  
  if (passwordForm.value.newPassword.length < 6) {
    passwordError.value = '新密码长度不能少于6个字符'
    return
  }
  
  try {
    isSubmitting.value = true
    passwordError.value = ''
    
    // 这里应该调用后端API更改密码
    // 此处仅为模拟成功的示例
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 重置表单
    passwordForm.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
    
    showChangePasswordForm.value = false
    alert('密码修改成功')
  } catch (error) {
    passwordError.value = '密码修改失败，请检查当前密码是否正确'
    console.error('修改密码失败:', error)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.profile-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  max-width: 800px;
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

.profile-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 2rem;
}

.profile-header {
  display: flex;
  align-items: center;
  margin-bottom: 2rem;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: #1867c0;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: bold;
  margin-right: 1.5rem;
}

.user-details h2 {
  margin: 0 0 0.5rem 0;
  font-size: 1.5rem;
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  background-color: #e3f2fd;
  color: #1867c0;
  border-radius: 4px;
  font-size: 0.9rem;
  font-weight: 500;
}

.profile-info {
  margin-bottom: 2rem;
}

.info-group {
  padding: 1rem 0;
  border-bottom: 1px solid #eee;
  display: flex;
  align-items: center;
}

.info-group:last-child {
  border-bottom: none;
}

.info-label {
  width: 100px;
  color: #666;
  font-weight: 500;
}

.info-value {
  flex: 1;
}

.profile-actions {
  padding-top: 1rem;
  border-top: 1px solid #eee;
}

.change-password-btn {
  padding: 0.75rem 1.5rem;
  background-color: #1867c0;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s;
}

.change-password-btn:hover {
  background-color: #0d47a1;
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
  width: 400px;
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
  font-size: 1.25rem;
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

input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

input:focus {
  outline: none;
  border-color: #1867c0;
}

.error-message {
  color: #f44336;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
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
</style> 