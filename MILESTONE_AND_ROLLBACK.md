# 项目里程碑与回退点管理文档 (Milestone & Rollback Guide)

---

## 📌 当前上线里程碑信息 (Milestone Info)

| 项目 / 属性 | 详细内容 |
| :--- | :--- |
| **里程碑版本 (Milestone Tag)** | `v1.0.0` |
| **回退点标签 (Rollback Tag)** | `rollback-point-v1.0.0` |
| **稳定发布分支 (Release Branch)** | `release/v1.0.0` |
| **Git Commit Hash** | `3e061ca51899959714ba6c293cd8b0856bbb1007` |
| **线上部署环境** | Cloudflare Pages (pepmake) |
| **部署预览 URL** | https://713d1d09.pepmake.pages.dev |
| **标记时间** | 2026-07-24 20:41 (UTC+8) |

---

## 🔄 快速回退指南 (Rollback Instructions)

如后续开发过程中出现意外或生产环境故障，可通过以下方法一键回退：

### 1. 代码库回退 (Local Code Rollback)

#### 方案 A：检出至回退点（不修改当前分支历史）
```bash
git checkout rollback-point-v1.0.0
```

#### 方案 B：硬重置当前分支至该回退点（丢弃回退点之后的新提交）
```bash
git checkout master
git reset --hard rollback-point-v1.0.0
```

---

### 2. 线上环境一键重新上线/回退 (Production Rollback)

如果在线上需要立即恢复至 `v1.0.0` 版本：

```bash
# 1. 切换至回退标签
git checkout rollback-point-v1.0.0

# 2. 重新构建
cmd /c "npm run build"

# 3. 部署上线
cmd /c "npx wrangler pages deploy dist"
```

*注意：也可以直接登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) -> Pages -> `pepmake` -> Deployments，找到 Deployment ID `713d1d09` 点击 **"Rollback to this deployment"** 按钮进行即时无缝回滚。*
