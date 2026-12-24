# hmm0214.github.io

Personal portfolio of Kiet Nguyen (Nguyễn Tuấn Kiệt), SOC analyst candidate. Live at **https://hmm0214.github.io**.

- Static page, no build step, no libraries, bilingual EN/VI: `index.html`, `assets/style.css`, `assets/app.js`.
- Link to the Vietnamese version directly with `?lang=vi`.
- Screenshots in `assets/img/` come from the public project repos:
  [wazuh-soc-lab](https://github.com/hmm0214/wazuh-soc-lab),
  [mssp-detection-lab](https://github.com/hmm0214/mssp-detection-lab),
  [trustwatch](https://github.com/hmm0214/trustwatch).

After changing the CSS or JS, run `python stamp.py` before committing. It refreshes the version in their URLs so browsers do not mix old cached files with a new page.
