const https = require('https');
const fs = require('fs');
const path = require('path');

const icons = [
  { url: 'https://img.icons8.com/ios-filled/50/999999/home.png', name: 'home.png' },
  { url: 'https://img.icons8.com/ios-filled/50/ff6b00/home.png', name: 'home-active.png' },
  { url: 'https://img.icons8.com/ios-filled/50/999999/thumbnails.png', name: 'category.png' },
  { url: 'https://img.icons8.com/ios-filled/50/ff6b00/thumbnails.png', name: 'category-active.png' },
  { url: 'https://img.icons8.com/ios-filled/50/999999/purchase-order.png', name: 'order.png' },
  { url: 'https://img.icons8.com/ios-filled/50/ff6b00/purchase-order.png', name: 'order-active.png' },
  { url: 'https://img.icons8.com/ios-filled/50/999999/user.png', name: 'profile.png' },
  { url: 'https://img.icons8.com/ios-filled/50/ff6b00/user.png', name: 'profile-active.png' }
];

const destDir = path.join(__dirname, 'src', 'static', 'icons');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

icons.forEach(icon => {
  const destPath = path.join(destDir, icon.name);
  const file = fs.createWriteStream(destPath);
  https.get(icon.url, function(response) {
    response.pipe(file);
    file.on('finish', function() {
      file.close();
      console.log(`Downloaded ${icon.name}`);
    });
  }).on('error', function(err) {
    fs.unlink(destPath, () => {});
    console.error(`Error downloading ${icon.name}: ${err.message}`);
  });
});
