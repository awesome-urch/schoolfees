module.exports = {
  apps: [
    {
      name: 'schoolfees-backend',
      cwd: '/var/www/schoolfees/backend',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        NODE_OPTIONS: '--dns-result-order=ipv4first',
        PORT: 5000
      },
      error_file: '/var/log/pm2/schoolfees-backend-error.log',
      out_file: '/var/log/pm2/schoolfees-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    },
    {
      name: 'schoolfees-frontend',
      cwd: '/var/www/schoolfees/frontend',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 1,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: '/var/log/pm2/schoolfees-frontend-error.log',
      out_file: '/var/log/pm2/schoolfees-frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    }
  ]
};
