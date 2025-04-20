# 报销系统

基于Vue 3和PostgreSQL的企业报销管理系统。

## 项目结构

```
reimbursement-system/
├── client/              # 前端Vue应用
│   └── vue-wen/
│       ├── src/         # 源代码
│       │   ├── components/  # 组件
│       │   ├── views/       # 页面
│       │   ├── stores/      # Pinia状态管理
│       │   └── router/      # 路由配置
│       └── ...
├── server/              # 后端Node.js/Express API
│   ├── index.js         # 主应用文件
│   └── package.json     # 依赖配置
└── database/            # 数据库相关文件
    └── init.sql         # 数据库初始化脚本
```

## 功能特性

- 用户认证与授权（员工、经理、管理员角色）
- 报销单创建、提交、审批、支付流程
- 报销单列表与详情查看
- 报销单状态追踪
- 管理员功能：用户管理、统计报表

## 技术栈

- **前端**：Vue 3, Pinia, Vue Router, Axios
- **后端**：Node.js, Express, JWT
- **数据库**：PostgreSQL

## 安装与运行

### 先决条件

- Node.js (>=14.x)
- npm 或 yarn
- PostgreSQL

### 数据库设置

1. 创建PostgreSQL数据库并运行初始化脚本：

```bash
psql -d postgres -f database/init.sql
```

### 后端设置

1. 进入服务器目录并安装依赖：

```bash
cd server
npm install
```

2. 创建并配置`.env`文件：

```
PORT=3000
DB_USER=peng
DB_HOST=localhost
DB_NAME=reimbursement_system
DB_PASSWORD=
DB_PORT=5432
JWT_SECRET=your_secret_key_change_this_in_production
```

3. 启动后端服务器：

```bash
npm run dev
```

### 前端设置

1. 进入客户端目录并安装依赖：

```bash
cd client/vue-wen
npm install
```

2. 启动开发服务器：

```bash
npm run dev
```

## 使用指南

### 登录系统

- 默认管理员账号：`admin` / 密码：`admin_password_to_be_hashed`

### 工作流程

1. **员工**：创建报销单并提交审批
2. **经理**：审批或拒绝报销单
3. **管理员**：标记已批准的报销单为已支付

## 开发者

此项目由[您的名字]开发。

## 许可证

MIT 