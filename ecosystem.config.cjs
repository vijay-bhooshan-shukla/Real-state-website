module.exports = {
  apps: [
    {
      name: "modernproperties",
      script: "app.js",
      cwd: "/var/www/modernproperties",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};

