-- 创建数据库
CREATE DATABASE reimbursement_system;

-- 连接到新创建的数据库
\c reimbursement_system;

-- 创建用户表
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  department VARCHAR(50),
  role VARCHAR(20) NOT NULL,  -- 'admin', 'manager', 'employee'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建报销单表
CREATE TABLE reimbursement_forms (
  id SERIAL PRIMARY KEY,
  form_number VARCHAR(20) UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id),
  title VARCHAR(100) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL, -- 'draft', 'submitted', 'approved', 'rejected', 'paid'
  approver_id INTEGER REFERENCES users(id),
  approval_date TIMESTAMP,
  payment_date TIMESTAMP,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建报销明细表
CREATE TABLE reimbursement_items (
  id SERIAL PRIMARY KEY,
  form_id INTEGER REFERENCES reimbursement_forms(id) ON DELETE CASCADE,
  expense_type VARCHAR(50) NOT NULL, -- 'travel', 'meals', 'accommodation', 'office', 'other'
  amount DECIMAL(10, 2) NOT NULL,
  expense_date DATE NOT NULL,
  description TEXT,
  receipt_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建审批流程记录表
CREATE TABLE approval_logs (
  id SERIAL PRIMARY KEY,
  form_id INTEGER REFERENCES reimbursement_forms(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(20) NOT NULL, -- 'submit', 'approve', 'reject', 'pay'
  comments TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认管理员用户 (密码需要在应用中使用bcrypt加密)
INSERT INTO users (username, password, full_name, email, role)
VALUES ('admin', 'admin_password_to_be_hashed', '系统管理员', 'admin@example.com', 'admin'); 