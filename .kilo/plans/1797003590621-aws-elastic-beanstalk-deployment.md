# AWS Elastic Beanstalk Deployment Plan

## Project: student-ai (Next.js 16.4.6)

### Prerequisites
- AWS account with admin permissions
- AWS CLI installed and configured (`aws configure`)
- EB CLI installed (`pip install awsebcli`)
- Node.js 20+ locally

---

## Phase 1: Prepare Application for EB

### 1.1 Create Production Build Script
Add to `package.json` scripts:
```json
"build": "next build",
"start": "next start"
```

### 1.2 Create `Procfile` (root directory)
```
web: npm start
```

### 1.3 Create `.ebextensions/nextjs.config.yaml`
```yaml
option_settings:
  aws:elasticbeanstalk:container:nodejs:
    NodeCommand: "npm start"
    NodeVersion: "20"
  aws:elasticbeanstalk:application:environment:
    NODE_ENV: "production"
    NEXT_TELEMETRY_DISABLED: "1"
```

### 1.4 Create `.platform/nginx/conf.d/nextjs.conf`
```nginx
client_max_body_size 10M;

location / {
    proxy_pass http://nodejs;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

### 1.5 Add `.elasticbeanstalk/config.yml` (auto-generated after `eb init`)

---

## Phase 2: Initialize Elastic Beanstalk

### 2.1 Run EB Init
```bash
eb init
```
- Select region (e.g., `us-east-1`)
- Application name: `student-ai`
- Platform: `Node.js 20`
- SSH keypair: Create new or select existing

### 2.2 Create Environment
```bash
eb create student-ai-prod --single
```
- `--single` = single instance (lower cost for learning)
- Wait 5-10 minutes for environment creation

---

## Phase 3: Configure Environment Variables

### 3.1 Via EB Console (Easiest for Learning)
1. Go to AWS Console → Elastic Beanstalk → `student-ai-prod`
2. Configuration → Software → Environment properties
3. Add:
   ```
   NEXT_PUBLIC_SUPABASE_URL = your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY = your-anon-key
   SUPABASE_SERVICE_ROLE_KEY = your-service-role-key
   NODE_ENV = production
   ```

### 3.2 Or Via CLI
```bash
eb setenv NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=...
```

---

## Phase 4: Deploy

### 4.1 First Deploy
```bash
eb deploy
```

### 4.2 Verify Deployment
```bash
eb status
eb open
```

---

## Phase 5: Ongoing Deployments

### 5.1 Deploy Updates
```bash
git add .
git commit -m "changes"
eb deploy
```

### 5.2 View Logs
```bash
eb logs
eb ssh  # for debugging
```

---

## Phase 6: Cost Optimization (Learning Phase)

| Setting | Value | Reason |
|---------|-------|--------|
| Instance type | `t3.micro` | Free tier eligible |
| Environment type | Single instance | No load balancer cost |
| Auto scaling | Min: 1, Max: 1 | Fixed cost |

---

## Troubleshooting Checklist

- [ ] Build passes locally: `npm run build`
- [ ] Environment variables set in EB console
- [ ] Supabase allows EB IP (or 0.0.0.0/0 for learning)
- [ ] Port 3000 exposed (handled by nginx config)
- [ ] `NEXT_TELEMETRY_DISABLED=1` set

---

## Next Steps (Future Enhancements)
1. Add GitHub Actions for CI/CD
2. Custom domain + HTTPS via Route 53 + ACM
3. Multi-instance + Load Balancer for production
4. RDS for local database if needed
5. CloudWatch alarms for monitoring