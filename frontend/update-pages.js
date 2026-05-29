const fs = require('fs');
const path = require('path');
const pagesJsonPath = path.join(__dirname, 'src', 'pages.json');
let data = JSON.parse(fs.readFileSync(pagesJsonPath, 'utf8'));

data.pages.forEach(p => {
    delete p.style.navigationBarBackgroundColor;
    delete p.style.navigationBarTextStyle;
});

fs.writeFileSync(pagesJsonPath, JSON.stringify(data, null, '\t'), 'utf8');
