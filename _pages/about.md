---
permalink: /
layout: profile
updated: "2027-01-02"
excerpt: "黄勋，厦门大学博士研究生，研究空间推理与感知、具身导航和三维视觉。Xun Huang studies spatial reasoning and perception, embodied navigation and 3D vision at Xiamen University."
redirect_from:
  - /about/
  - /about.html
---
{% assign papers = site.data.papers %}
{% assign scholar = site.data.metrics.scholar %}
{% assign scholar_user = site.author.googlescholar | split: 'user=' | last | split: '&' | first %}
{% assign github = site.data.metrics.github %}
{% assign hf = site.data.metrics.huggingface %}
{% assign published_papers = papers | where: "status", "published" %}
{% assign accepted_papers = papers | where: "status", "accepted" %}
{% assign formal_papers = published_papers | concat: accepted_papers %}
{% assign preprints = papers | where: "status", "preprint" | size %}
{% assign unknown = papers | where: "status", "unknown" | size %}
{% assign total_first = papers | where: "first", true | size %}
{% assign first_count = formal_papers | where: "first", true | size %}
{% assign submitted = papers | where: "first", true | where: "submitted", true | size %}
{% assign embodied = papers | where: "area", "embodied" | size %}
{% assign tpami = formal_papers | where: "venue", "TPAMI" | size %}
{% comment %}CCF 7th edition, A-ranked venues recognized by venues.py. Only formal main-track papers qualify.{% endcomment %}
{% assign ccf_names = "TPAMI|IJCV|JMLR|TIP|AAAI|NeurIPS|ACL|CVPR|ICCV|ICML|IJCAI|ACM MM|SIGGRAPH" | split: "|" %}
{% assign ccf_total = 0 %}
{% assign ccf_first = 0 %}
{% assign ccf_keys = "" %}
{% for item in formal_papers %}
  {% if ccf_names contains item.venue %}
    {% assign ccf_total = ccf_total | plus: 1 %}
    {% if item.first %}{% assign ccf_first = ccf_first | plus: 1 %}{% endif %}
    {% assign ccf_keys = ccf_keys | append: item.id | append: "," %}
  {% endif %}
{% endfor %}
{% assign ccf_ids = ccf_keys | split: "," %}
{% assign first_cites = 0 %}
{% assign first_indexed = 0 %}
{% for item in papers %}
  {% if item.first %}
    {% assign indexed = scholar.papers[item.id] %}
    {% if indexed %}
      {% assign first_cites = first_cites | plus: indexed.citations %}
      {% assign first_indexed = first_indexed | plus: 1 %}
    {% endif %}
  {% endif %}
{% endfor %}
<div id="home">
<section id="about-me" class="intro" aria-labelledby="person">
  <div class="wrap hero">
    <div class="bio" itemscope itemtype="https://schema.org/Person">
      <div class="identity">
        <div class="portrait"><img src="/{{ site.author.avatar }}" alt="黄勋 Xun Huang" itemprop="image" fetchpriority="high" width="98" height="98"></div>
        <div>
          <h1 id="person"><span lang="zh-CN">{{ site.author.name }}</span> <span itemprop="name">Xun Huang</span></h1>
          <div class="affiliation"><i></i><span class="zh">厦门大学 · 博士研究生</span><span class="en" lang="en">PhD Student · Xiamen University</span></div>
        </div>
      </div>
      <p class="zh">我在<a href="https://www.xmu.edu.cn/">厦门大学</a>攻读博士学位，由<a href="http://bjzgca.bjedu.cn:81">北京中关村学院</a>联合培养，师从<a href="https://informatics.xmu.edu.cn/info/1385/26639.htm">温程璐</a>教授和<a href="https://chwang.xmu.edu.cn/">王程</a>教授。我研究<strong>空间推理与感知</strong>，关注智能体如何从不同视角理解物体间的空间关系，并在陌生环境中寻找目标。我也研究多模态协同感知与鲁棒三维目标检测。</p>
      <p class="en" lang="en">I’m a PhD student at <a href="https://www.xmu.edu.cn/">Xiamen University</a> in a joint program with <a href="http://bjzgca.bjedu.cn:81">Zhongguancun Academy</a>, advised by Professors <a href="https://informatics.xmu.edu.cn/info/1385/26639.htm">Chenglu Wen</a> and <a href="https://chwang.xmu.edu.cn/">Cheng Wang</a>. I study <strong>spatial reasoning and perception</strong>. My work explores how agents use multiple views to find objects and navigate unfamiliar environments. I also work on cooperative perception and robust 3D object detection.</p>
      <div class="topics"><a href="#beyond-spatial-benchmarks" data-pick="spatial">Spatial Reasoning</a><a href="#msgnav" data-pick="navigation">Embodied AI</a><a href="#v2x-r" data-pick="perception">3D Perception</a></div>
      <div class="social">
        <a class="primary" href="mailto:{{ site.author.email }}" itemprop="email"><svg class="ico" aria-hidden="true"><use href="#i-mail"/></svg> <span class="zh">联系我</span><span class="en" lang="en">Email</span></a>
        <a href="{{ site.author.googlescholar }}" itemprop="sameAs"><svg class="ico" aria-hidden="true"><use href="#i-scholar"/></svg> Scholar</a>
        <a href="https://github.com/{{ site.author.github }}" itemprop="sameAs"><i class="github" aria-hidden="true"></i> GitHub</a>
        <details id="networks"><summary aria-label="更多链接 / More profiles"><svg class="ico" aria-hidden="true"><use href="#i-dot"/></svg></summary>
          <div><a href="https://huggingface.co/{{ site.author.huggingface }}" itemprop="sameAs">Hugging Face <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a><a href="{{ site.author.dblp }}">DBLP <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a><a href="{{ site.author.orcid }}">ORCID <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a><a href="{{ site.author.uri }}">CSDN <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></div>
        </details>
      </div>
    </div>
    <figure class="scene js-only">
      <div class="scene-grid"></div>
      <button id="motion" type="button" aria-label="暂停动画" aria-describedby="scene-info">
        <canvas class="viewport" aria-hidden="true"></canvas>
      </button>
      <figcaption id="scene-info" class="sr"><span class="zh">室内机器人寻找目标和室外车辆感知的循环点云动画</span><span class="en" lang="en">A looping point cloud animation of indoor robot navigation and outdoor vehicle perception</span></figcaption>
    </figure>
  </div>
</section>
<div class="wrap">
  <div class="stats">
    <a class="stat publications" data-stat="papers" href="#-lwzl">
      <span class="stat-label"><svg class="ico" aria-hidden="true"><use href="#i-book"/></svg><span class="zh">论文总数</span><span class="en" lang="en">All papers</span></span>
      <strong data-num>{{ papers.size }}</strong>
      <span class="stat-detail"><span class="zh">一作</span><span class="en" lang="en">First author</span> <span class="stat-ratio"><b>{{ total_first }}</b> / <span>{{ papers.size }}</span></span></span>
    </a>
    <a class="stat stat-ccfa" data-stat="ccfa" href="#-lwzl" data-view="ccfa">
      <span class="stat-label"><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">CCF-A 类论文</span><span class="en" lang="en">CCF-A papers</span></span>
      <strong data-num>{{ ccf_total }}</strong>
      <span class="stat-detail"><span class="zh">一作</span><span class="en" lang="en">First author</span> <span class="stat-ratio"><b>{{ ccf_first }}</b> / <span>{{ ccf_total }}</span></span></span>
    </a>
    <a class="stat stat-citations" data-stat="citations" href="{{ site.author.googlescholar | escape }}">
      <span class="stat-label"><svg class="ico" aria-hidden="true"><use href="#i-scholar"/></svg><span class="zh">学术引用</span><span class="en" lang="en">Citations</span></span>
      <strong data-num>{{ scholar.citations }}</strong>
      <span class="stat-detail"><span class="zh">一作</span><span class="en" lang="en">First author</span> <span class="stat-ratio"><b>{{ first_cites }}</b> / <span>{{ scholar.citations }}</span></span></span>
    </a>
    <a class="stat stat-github" data-stat="github" href="https://github.com/{{ site.author.github }}?tab=repositories">
      <span class="stat-label"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg>GitHub Stars</span>
      <strong data-num>{{ github.stars }}</strong>
      <span class="stat-detail"><span class="zh">个人公开仓库</span><span class="en" lang="en">Public repositories</span> <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></span>
    </a>
    <a class="stat downloads" data-stat="downloads" href="https://huggingface.co/{{ hf.author }}">
      <span class="stat-label"><svg class="ico" aria-hidden="true"><use href="#i-download"/></svg><span class="zh">Hugging Face 下载</span><span class="en" lang="en">Hugging Face downloads</span></span>
      <strong data-num data-downloads>{{ hf.downloads }}</strong>
      <span class="stat-detail"><span class="zh">模型与数据集累计</span><span class="en" lang="en">Models & datasets</span> <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></span>
    </a>
  </div>
  <section class="highlights" id="highlights">
    <div class="title-line"><h2><span class="zh">一作代表作</span><span class="en" lang="en">First-author highlights</span><small aria-hidden="true">First-author highlights</small></h2><a class="textlink" href="#-lwzl"><span class="zh">全部论文</span><span class="en" lang="en">All papers</span><svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg></a></div>
    <div class="picks">
      {% for p in papers %}{% if p.first %}
      {% assign record = scholar.papers[p.id] %}{% assign project = github.projects[p.id] %}
      <a class="pick{% if p.source == 'scholar' %} imported{% endif %}" title="{{ p.title | escape }}" href="#{{ p.id }}" data-pick="{{ p.id }}">
        <span class="venue">{% if p.venue == 'TPAMI' %}IEEE {% endif %}{{ p.venue | escape }} {{ p.year | escape }}{% if p.oral %} · Oral{% endif %}</span>
        <svg class="emblem" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          {% case p.id %}{% when 'beyond-spatial-benchmarks' %}<path d="M18 49h15q12 0 12-8t-12-8h-9q-9 0-9-8t9-8h11M59 17q0 8-10 17Q39 25 39 17a10 10 0 1 1 20 0Z"/><circle cx="49" cy="17" r="3.6"/><circle cx="12" cy="49" r="6"/>
          {% when 'tpami-survey' %}<path d="M18 36C2 34 4 16 18 16 23 1 45 4 47 20 62 20 62 36 49 36H18ZM18 42l-5 9m18-9-7 13m20-13-5 9m16-9-7 13"/>
          {% when 'msgnav' %}<path d="M9 46 24 15 50 9 54 38 34 53 9 46Zm15-31 30 23M9 46l45-8M24 15l10 38"/><circle cx="9" cy="46" r="4"/><circle cx="24" cy="15" r="4"/><circle cx="50" cy="9" r="4"/><circle cx="54" cy="38" r="4"/><circle cx="34" cy="53" r="4"/>
          {% when 'v2x-r' %}<path d="m7 40 12-7 12 7v13l-12 7-12-7zM7 40l12 7 12-7M19 47v13M35 14l11-7 12 7v13l-12 7-11-7zm0 0 11 7 12-7M46 21v13M13 27q0-17 16-17m22 30q0 14-14 14" />
          {% when 'l4dr' %}<ellipse cx="32" cy="34" rx="28" ry="20"/><ellipse cx="32" cy="34" rx="19" ry="13"/><ellipse cx="32" cy="34" rx="9" ry="6"/><path d="M32 34 54 8M32 12v7M32 49v8M1 34h9m44 0h9"/><circle cx="54" cy="8" r="2"/>
          {% when 'sunshine-to-rainstorm' %}<circle cx="23" cy="24" r="12"/><path d="M23 3v4m0 34v4M2 24h4m34 0h4M8 9l3 3m24 24 3 3M8 39l3-3m24-24 3-3M19 56 56 19m-2 13-9 16m13-6-6 12M38 50l-4 8"/>
          {% else %}<path d="M11 7h27l13 13v36H11zM38 7v14h13M20 30h22M20 39h22M20 48h12"/>{% endcase %}
        </svg>
        <strong>{{ p.short | escape }}</strong>
        <span class="micro">
          {% if p.submitted %}<b><span class="zh">在投</span><span class="en" lang="en">Submitted</span></b>{% elsif p.status == 'accepted' %}<b><span class="zh">已录用</span><span class="en" lang="en">Accepted</span></b>{% endif %}
          {% if record %}<span class="cites">{{ record.citations }} <span class="zh">引用</span><span class="en" lang="en">cites</span></span>{% endif %}
          {% if project %}<span class="stars" title="{{ project.repo | escape }} · GitHub Stars"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg> {{ project.stars }}</span>{% endif %}
        </span>
      </a>
      {% endif %}{% endfor %}
    </div>
  </section>
  <section class="research block" id="-lwzl">
    <h2><span class="zh">科研成果</span><span class="en" lang="en">Publications</span><small aria-hidden="true">Publications</small></h2>
    <div class="summary">
      <p class="zh">共 {{ papers.size }} 篇论文，已发表 {{ published_papers.size }} 篇、已录用 {{ accepted_papers.size }} 篇、预印本 {{ preprints }} 篇{% if unknown > 0 %}、发表信息待确认 {{ unknown }} 篇{% endif %}。其中一作论文 {{ total_first }} 篇，{{ first_count }} 篇已发表或录用{% if submitted > 0 %}，{{ submitted }} 篇在投{% endif %}。</p>
      <p class="en" lang="en">Of my {{ papers.size }} papers, {{ published_papers.size }} are published, {{ accepted_papers.size }} {% if accepted_papers.size == 1 %}has{% else %}have{% endif %} been accepted{% if unknown > 0 %}, {{ unknown }} {% if unknown == 1 %}awaits{% else %}await{% endif %} publication details{% endif %} and {{ preprints }} {% if preprints == 1 %}is a preprint{% else %}are preprints{% endif %}. I am first author on {{ total_first }} papers, including {{ first_count }} published or accepted{% if submitted > 0 %} and {{ submitted }} submitted{% endif %}.</p>
      <p class="metric-notes zh"><a href="https://www.ccf.org.cn/Academic_Evaluation/By_category/">CCF 第七版目录</a>中的 A 类期刊及会议主会论文共 {{ ccf_total }} 篇（含已录用），其中 {{ ccf_first }} 篇为一作。Google Scholar 已收录 {{ first_indexed }} 篇一作论文，共获 {{ first_cites }} 次引用。</p>
      <p class="metric-notes en" lang="en">I have {{ ccf_total }} published or accepted papers in <a href="https://www.ccf.org.cn/Academic_Evaluation/By_category/">CCF-A journals and main conferences</a> (7th edition), including {{ ccf_first }} as first author. My {{ first_indexed }} first-author papers indexed by Google Scholar have {{ first_cites }} citations.</p>
      <div class="venues">
        {% assign venues = formal_papers | map: "venue" | uniq | sort %}
        {% for venue in venues %}<span>{{ venue | escape }} <b>{{ formal_papers | where: "venue", venue | size }}</b></span>{% endfor %}
      </div>
      <small class="metrics">
        <a href="{{ site.author.googlescholar | escape }}">Google Scholar</a> · {{ scholar.citations }} <span class="zh">次引用</span><span class="en" lang="en">citations</span> · h-index {{ scholar.h_index }} · i10-index {{ scholar.i10_index }} · <time datetime="{{ scholar.updated }}">{{ scholar.updated | slice: 0, 10 }}</time>
        <em></em> <a href="https://github.com/{{ site.author.github }}?tab=repositories">GitHub Stars</a> · {{ github.stars }} · <time datetime="{{ github.updated }}">{{ github.updated | slice: 0, 10 }}</time>
        <em></em> <a href="https://huggingface.co/{{ hf.author }}">Hugging Face</a> · <span class="zh">累计下载</span><span class="en" lang="en">All-time downloads</span> <span data-downloads>{{ hf.downloads }}</span> · <time datetime="{{ hf.updated }}">{{ hf.updated | slice: 0, 10 }}</time>
      </small>
    </div>
    <div class="tools js-only">
      <div class="filters">
        <button type="button" data-filter="all" aria-pressed="true"><span class="zh">全部</span><span class="en" lang="en">All</span> <b>{{ papers.size }}</b></button>
        <button type="button" data-filter="first" aria-pressed="false"><span class="zh">一作</span><span class="en" lang="en">First author</span> <b>{{ total_first }}</b></button>
        <button type="button" data-filter="ccfa" aria-pressed="false">CCF-A <b>{{ ccf_total }}</b></button>
        <button type="button" data-filter="embodied" aria-pressed="false"><span class="zh">具身智能</span><span class="en" lang="en">Embodied AI</span> <b>{{ embodied }}</b></button>
        <button type="button" data-filter="tpami" aria-pressed="false"><span class="zh">TPAMI</span><span class="en" lang="en">TPAMI</span> <b>{{ tpami }}</b></button>
        <button type="button" data-filter="preprint" aria-pressed="false"><span class="zh">预印本</span><span class="en" lang="en">Preprints</span> <b>{{ preprints }}</b></button>
      </div>
      <label class="search"><svg class="ico" aria-hidden="true"><use href="#i-search"/></svg><input type="search" id="query" placeholder="搜索论文、作者或年份" aria-label="搜索论文、作者或年份"></label>
    </div>
    <div aria-live="polite" class="sr" id="results"></div>
    <div class="papers">
    {% for p in papers %}
      {% assign record = scholar.papers[p.id] %}{% assign project = github.projects[p.id] %}
      <article id="{{ p.id }}" class="paper{% if p.image or p.id == 'tpami-survey' %} featured{% endif %}" data-short="{{ p.short | escape }}" data-status="{{ p.status }}" data-area="{{ p.area | escape }}"{% if p.previousTitle %} data-alias="{{ p.previousTitle | escape }}"{% endif %} data-venue="{{ p.venue | escape }}" data-first="{{ p.first }}" data-ccfa="{% if ccf_ids contains p.id %}true{% else %}false{% endif %}" data-year="{{ p.year | escape }}">
        {% if p.id == 'tpami-survey' %}
        <figure class="photo">
          <img src="/images/boreas-rain.jpg" width="640" height="360" loading="lazy" alt="Rainy street scene from the Boreas dataset">
          <figcaption><a href="https://github.com/ylwhxht/Awesome-3D_Object_Detection_in_Adverse_Weather/blob/main/images/CAMERA-SOURCES.md">Boreas · CC BY 4.0 <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></figcaption>
        </figure>
        {% elsif p.image %}
        <a class="graphic" href="{{ p.image }}" target="_blank" rel="noopener" title="{{ p.short | escape }} · Figure"><img src="{{ p.image }}" loading="lazy" alt="{{ p.short | escape }} · Figure"><svg class="ico" aria-hidden="true"><use href="#i-expand"/></svg></a>
        {% endif %}
        <div class="paper-body">
          <div class="meta">
            <span class="pub">{% if p.venue == 'TPAMI' %}IEEE {% endif %}{{ p.venue | escape }} {{ p.year | escape }}{% if p.oral %} · Oral{% endif %}</span>
            {% if p.status == 'accepted' %}<b><span class="zh">已录用</span><span class="en" lang="en">Accepted</span></b>{% endif %}
            {% if p.submitted %}<b><span class="zh">在投</span><span class="en" lang="en">Submitted</span></b>{% endif %}
            {% if p.status == 'preprint' %}<small><span class="zh">预印本</span><span class="en" lang="en">Preprint</span></small>{% endif %}
            {% if p.status == 'unknown' %}<small><span class="zh">发表信息待确认</span><span class="en" lang="en">Publication details pending</span></small>{% endif %}
            {% if p.first %}<small><span class="zh">第一作者</span><span class="en" lang="en">First author</span></small>{% endif %}
            {% if p.topic %}<small class="zh">{{ p.topic }}</small>{% endif %}
            {% if record %}<small><a class="cites" href="{{ site.author.googlescholar | escape }}&amp;view_op=view_citation&amp;citation_for_view={{ scholar_user }}:{{ record.ref | escape }}">{{ record.citations }} <span class="zh">引用</span><span class="en" lang="en">{% if record.citations == 1 %}citation{% else %}citations{% endif %}</span></a></small>{% endif %}
            {% if project %}<small><a class="stars" href="https://github.com/{{ project.repo | escape }}/stargazers" title="{{ project.repo | escape }} · GitHub Stars"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg> {{ project.stars }}</a></small>{% endif %}
          </div>
          <h3 lang="en">{{ p.title | escape }}</h3>
          {% if p.authors.size > 0 %}<p class="byline">
            {% for a in p.authors %}{% if a == 'Xun Huang' %}<strong>{{ a | escape }}</strong>{% else %}{{ a | escape }}{% endif %}{% unless forloop.last %}, {% endunless %}{% endfor %}
            {% if p.id == 'tpami-survey' and p.authors.size == 1 %}<span class="zh">等</span><span class="en" lang="en">et al.</span>{% endif %}
            {% if p.id == 'tpami-survey' and p.status == 'accepted' and record == nil %}<span>·</span> <span class="zh">全文即将公开</span><span class="en" lang="en">Full paper coming soon</span>{% endif %}
          </p>{% endif %}
          {% if p.blurb %}<p class="blurb zh">{{ p.blurb }}</p><p class="blurb en" lang="en">{{ p.blurbEn }}</p>{% endif %}
          <div class="actions">
            {% for link in p.links %}
            <a href="{{ link.url | escape }}" data-kind="{{ link.kind }}" target="_blank" rel="noopener">
              {% case link.kind %}{% when 'project' %}<span class="zh">项目主页</span><span class="en" lang="en">Project</span>{% when 'library' %}<span class="zh">文献库</span><span class="en" lang="en">Paper library</span>{% when 'paper' %}<span class="zh">论文</span><span class="en" lang="en">Paper</span>{% when 'code' %}<span class="zh">代码</span><span class="en" lang="en">Code</span>{% when 'dataset' %}<span class="zh">数据集</span><span class="en" lang="en">Dataset</span>{% when 'models' %}<span class="zh">模型</span><span class="en" lang="en">Models</span>{% when 'scholar' %}Scholar{% else %}GitHub{% endcase %} <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg>
            </a>
            {% endfor %}
          </div>
        </div>
      </article>
    {% endfor %}
    </div>
    <div id="empty" hidden><span class="zh">未找到匹配的论文。</span><span class="en" lang="en">No matching papers.</span> <button type="button"><span class="zh">清除筛选</span><span class="en" lang="en">Clear filters</span></button></div>
  </section>
  <section id="-xl" class="block">
    <h2><span class="zh">教育经历</span><span class="en" lang="en">Education</span><small aria-hidden="true">Education</small></h2>
    <ol class="education">
      <li>
        <span class="time">2024.09 — <span class="zh">至今</span><span class="en" lang="en">Present</span></span>
        <img loading="lazy" width="48" height="48" src="/images/xmu_transparent.png" alt="">
        <div><h3><a href="https://www.xmu.edu.cn/"><span class="zh">厦门大学</span><span class="en" lang="en">Xiamen University</span><svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></h3><p><span class="zh">人工智能研究院 · 博士（硕博连读）</span><span class="en" lang="en">Institute of Artificial Intelligence · PhD program</span></p></div>
        <small><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><span class="zh">福建，厦门</span><span class="en" lang="en">Xiamen, Fujian</span></small>
      </li>
      <li>
        <span class="time">2024.09 — <span class="zh">至今</span><span class="en" lang="en">Present</span></span>
        <img loading="lazy" width="48" height="48" src="/images/bza_logo_white.png" alt="">
        <div><h3><a href="http://bjzgca.bjedu.cn:81"><span class="zh">北京中关村学院</span><span class="en" lang="en">Zhongguancun Academy</span><svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></h3><p><span class="zh">博士联合培养</span><span class="en" lang="en">Joint doctoral program</span></p></div>
        <small><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><span class="zh">北京</span><span class="en" lang="en">Beijing</span></small>
      </li>
      <li>
        <span class="time">2022.09 — 2024.06</span>
        <img loading="lazy" width="48" height="48" src="/images/xmu_transparent.png" alt="">
        <div><h3><a href="https://www.xmu.edu.cn/"><span class="zh">厦门大学</span><span class="en" lang="en">Xiamen University</span><svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></h3><p><span class="zh">信息学院 · 硕士阶段（推免）</span><span class="en" lang="en">School of Informatics · Graduate studies</span></p></div>
        <small><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><span class="zh">福建，厦门</span><span class="en" lang="en">Xiamen, Fujian</span></small>
      </li>
      <li>
        <span class="time">2018.09 — 2022.06</span>
        <img loading="lazy" width="48" height="48" src="/images/jmu.png" alt="">
        <div><h3><a href="https://www.jmu.edu.cn/"><span class="zh">集美大学</span><span class="en" lang="en">Jimei University</span><svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></h3><p><span class="zh">信息工程学院 · 本科，GPA 与综合排名均为 1/116</span><span class="en" lang="en">School of Information Engineering · Bachelor’s degree, ranked 1/116 by GPA and overall</span></p></div>
        <small><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><span class="zh">福建，厦门</span><span class="en" lang="en">Xiamen, Fujian</span></small>
      </li>
    </ol>
  </section>
  <div class="distinctions">
    <section id="-jsjx" class="block">
      <h2><span class="zh">竞赛奖项</span><span class="en" lang="en">Competitions</span><small aria-hidden="true">Competitions</small></h2>
      <ul class="awards">
        <li><time>2021.05</time><div><span class="zh">ACM-ICPC 国际大学生程序设计竞赛</span><span class="en" lang="en">ACM-ICPC</span><small><span class="zh">西安邀请赛铜奖、银川站铜奖</span><span class="en" lang="en">Bronze medals · Xi’an Invitational and Yinchuan</span></small></div></li>
        <li><time>2021.05</time><div><span class="zh">中国高校计算机大赛 · 团体程序设计天梯赛</span><span class="en" lang="en">China Collegiate Computing Contest · Team Programming Ladder Tournament</span><small><span class="zh">团队全国金奖、福建省特等奖</span><span class="en" lang="en">National gold and Fujian special prize · Team</span></small></div></li>
        <li><time>2020.11</time><div><span class="zh">CCPC 中国大学生程序设计竞赛</span><span class="en" lang="en">China Collegiate Programming Contest</span><small><span class="zh">威海站铜奖</span><span class="en" lang="en">Bronze medal · Weihai</span></small></div></li>
        <li><time>2020.10</time><div><span class="zh">蓝桥杯大赛 · 软件类 C/C++ 程序设计</span><span class="en" lang="en">Lanqiao Cup · C/C++ programming</span><small><span class="zh">福建省一等奖、全国一等奖</span><span class="en" lang="en">First prize · Fujian and national finals</span></small></div></li>
        <li><time>2019.10</time><div><span class="zh">CCPC 中国大学生程序设计竞赛</span><span class="en" lang="en">China Collegiate Programming Contest</span><small><span class="zh">哈尔滨站铜奖</span><span class="en" lang="en">Bronze medal · Harbin</span></small></div></li>
      </ul>
    </section>
    <section id="-rych" class="block">
      <h2><span class="zh">荣誉称号</span><span class="en" lang="en">Honors</span><small aria-hidden="true">Honors</small></h2>
      <ul class="honors">
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">本科生国家奖学金</span><span class="en" lang="en">National Scholarship for Undergraduates</span></li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">专业一等奖学金（8 次）</span><span class="en" lang="en">First-class academic scholarship (8 times)</span></li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">厦门市陈嘉庚奖学金</span><span class="en" lang="en">Xiamen Tan Kah Kee Scholarship</span></li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">校级三好学生</span><span class="en" lang="en">University Merit Student</span></li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">优秀共青团员</span><span class="en" lang="en">Outstanding Youth League Member</span></li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">优秀学生干部</span><span class="en" lang="en">Outstanding Student Leader</span></li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-award"/></svg><span class="zh">优秀毕业生</span><span class="en" lang="en">Outstanding Graduate</span></li>
      </ul>
    </section>
  </div>
  <section id="-qtjl" class="block">
    <h2><span class="zh">其他经历</span><span class="en" lang="en">Experience</span><small aria-hidden="true">Experience</small></h2>
    <div class="experience">
      <div><svg class="ico" aria-hidden="true"><use href="#i-code"/></svg><h3><span class="zh">PAT 顶级考试</span><span class="en" lang="en">PAT Top Level</span></h3><p><span class="zh">PAT 顶级考试满分 100 分。当年成绩可按 1.5 倍换算为浙江大学计算机学院复试上机满分。</span><span class="en" lang="en">I scored 100/100 on the PAT Top Level exam, equivalent that year to full marks on Zhejiang University’s computer science admissions programming exam.</span></p></div>
      <div><svg class="ico" aria-hidden="true"><use href="#i-file"/></svg><h3><span class="zh">学术审稿</span><span class="en" lang="en">Peer review</span></h3><p><span class="zh">担任 IEEE TPAMI、T-ITS、GRSL 和 PRCV 审稿人，并协助评审 CVPR、ECCV 和 NeurIPS 论文。</span><span class="en" lang="en">I review for IEEE TPAMI, T-ITS, GRSL and PRCV, and have assisted with reviews for CVPR, ECCV and NeurIPS.</span></p></div>
      <div><svg class="ico" aria-hidden="true"><use href="#i-book"/></svg><h3><a href="{{ site.author.uri }}"><span class="zh">技术写作</span><span class="en" lang="en">Technical writing</span> <svg class="ico" aria-hidden="true"><use href="#i-ext"/></svg></a></h3><p><span class="zh">在 CSDN 发表 112 篇原创文章，累计阅读量超过 12 万，获得上千次点赞与收藏。</span><span class="en" lang="en">My 112 original CSDN articles have received over 120,000 views and more than 1,000 likes and bookmarks.</span></p></div>
    </div>
  </section>
  <section id="-yl" class="block games">
    <h2><span class="zh">娱乐活动</span><span class="en" lang="en">Gaming</span><small aria-hidden="true">Gaming</small></h2>
    <div class="gallery">
      <a class="graphic" href="/images/gaoxiao.jpg" target="_blank" rel="noopener"><img src="/images/gaoxiao.jpg" loading="lazy" alt=""><span><strong><span class="zh">金铲铲之战</span><span class="en" lang="en">Golden Spatula</span></strong><span class="zh">高校赛八强</span><span class="en" lang="en">Top eight in the collegiate tournament</span></span><svg class="ico" aria-hidden="true"><use href="#i-expand"/></svg></a>
      <a class="graphic" href="/images/lol.jpg" target="_blank" rel="noopener"><img src="/images/lol.jpg" loading="lazy" alt=""><span><strong><span class="zh">英雄联盟</span><span class="en" lang="en">League of Legends</span></strong><span class="zh">艾欧尼亚单双排 · 超凡大师</span><span class="en" lang="en">Master · Ionia solo/duo queue</span></span><svg class="ico" aria-hidden="true"><use href="#i-expand"/></svg></a>
      <a class="graphic" href="/images/chanchan.jpg" target="_blank" rel="noopener"><img src="/images/chanchan.jpg" loading="lazy" alt=""><span><strong><span class="zh">金铲铲之战</span><span class="en" lang="en">Golden Spatula</span></strong><span class="zh">最强王者 · 千分，全服前 400 名</span><span class="en" lang="en">Challenger · 1,000 points, top 400 on the server</span></span><svg class="ico" aria-hidden="true"><use href="#i-expand"/></svg></a>
    </div>
  </section>
</div>
<dialog id="lightbox" aria-labelledby="caption"><button type="button" aria-label="关闭 / Close"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button><img alt=""><p id="caption"></p></dialog>
</div>
