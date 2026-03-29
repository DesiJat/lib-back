import os
import re
import urllib.request

# Headers to ensure we get woff2
HEADERS = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0.0.0 Safari/537.36'}

def download(url, dest):
    print(f"Downloading {url} to {dest}")
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req) as response, open(dest, 'wb') as out_file:
        out_file.write(response.read())

def process_css(url, css_filename, fonts_dir, css_dir):
    os.makedirs(fonts_dir, exist_ok=True)
    os.makedirs(css_dir, exist_ok=True)
    
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req) as response:
        css = response.read().decode('utf-8')
    
    urls = re.findall(r'url\((https://[^)]+)\)', css)
    for font_url in set(urls):
        font_name = font_url.split('/')[-1]
        local_path = os.path.join(fonts_dir, font_name)
        if not os.path.exists(local_path):
            download(font_url, local_path)
        css = css.replace(font_url, f'../fonts/{font_name}')
        
    with open(os.path.join(css_dir, css_filename), 'w') as f:
        f.write(css)

def main():
    base_dir = '/Users/apple/data/LIFE_LIBRARY/assets'
    libs_dir = os.path.join(base_dir, 'js', 'libs')
    css_dir = os.path.join(base_dir, 'css')
    fonts_dir = os.path.join(base_dir, 'fonts')
    
    os.makedirs(libs_dir, exist_ok=True)
    
    # Download tailwind
    download('https://cdn.tailwindcss.com?plugins=forms,container-queries', os.path.join(libs_dir, 'tailwindcss.js'))
    
    # Download marked
    download('https://cdn.jsdelivr.net/npm/marked/marked.min.js', os.path.join(libs_dir, 'marked.min.js'))
    
    # Download Inter & Newsreader fonts
    process_css(
        'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&display=swap',
        'fonts.css',
        fonts_dir,
        css_dir
    )
    
    # Download Material Symbols
    process_css(
        'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap',
        'icons.css',
        fonts_dir,
        css_dir
    )
    print("All assets downloaded successfully.")

if __name__ == '__main__':
    main()
