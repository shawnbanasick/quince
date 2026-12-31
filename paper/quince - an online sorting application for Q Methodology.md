---
title: "Quince: An open-source web application for Q methodology data collection"
tags:
  - Javascript/Html
  - Q Methodology
  - qualitative research methods
authors:
  - name: Shawn Banasick
    orcid: 0000-0003-2696-5874
    corresponding: true
    affiliation: 1
  - name: Stephen Jeffares
    orcid: 0000-0001-7613-5479
    affiliation: 2
affiliations:
  - name: Kobe College, Japan
    index: 1
  - name: University of Birmingham, UK
    index: 2
date: 13 January 2027
bibliography: paper.bib
---

# Summary (about 200 words)

Q methodology is a qualitative research methodology that seeks to uncover subjectivities (Williamson , Brown , McCuen and ). At the core of the methodology is the Q sorting procedure. Traditionally performed with physical materials, in recent years a demand to perform Q sorting procedures has arisen. Quince is software for digital Q sorting. It provides both a desktop and mobile sorting experience. The settings files can be easily customized by the researcher. The GUI can also be translated into any (left-to-right) language. As Q methodology has gained popularity, a need for low-cost, easy to setup and use solutions have become necessary. It provides functionality not available in other packages, such as linking consecutive sorts, questionnaire survey, and preservation of results on reload. Quince incorporates the thinning process to improve the sorting process, increasing the reliability of mobile-based sorts.

# Statement of Need (about 500 words)

Using an online service leads to concerns about data privacy. Quince provides researchers a way to improve control over participant data. Also, language options are limited.

- multilingual
- easy for non-technical people
- data sovereignty
- desktop and mobile,
- medical uses rising - customizable headers, not just numbers

# State of the Field (about 500 words)

Commercial:
Q Method Software $99/month
Q-sortware - commercial? English only? mobile?
VQMethod - $59/study

Open Source:
Qmethod - requires technical expertise, written in Angular, sparse instructions

Not Open Source, but Free
polia - free, but English only?
Q-tip - doesn't work on mobile, better suited to smaller studies

# Software Design (about 700 words + 2 digrams)

Quince is the combination of two previous projects: EQ Web Sort (Banasick ) and POETQ (Jeffares ). Designed from the start to be multi-lingual, unlike other Q sorting applications. POETQ created an innovative sorting process in which the participants go through a multi-step process to gradually refine there evaluations of the project statements.

Maintain similar desktop and mobile experiences to help maintain consistency of results

Four xml files control the customization of the software general project configuration, project statements, q sort design pattern, and GUI language. The use of the xml language file means that any left-to-right language can be used for a research project.

Can be loaded on any static web host.

# Research Impact Statement (about 400 words)

Quince creates a viable alternative to the commercial offerings for online Q sorting.

Basis for future developments, such as image sorting (currently only offered by the commercial app (QMethod), and local digital sorting (in which the researcher does in-person session, and uses an offline digital device for the sorting).

# AI useage disclosure

All core structural designs were made by the authors without assistance from AI tools. Some sections of the source code were modified by generative AI tools including OpenAI's chatGPT, GitHub Copilot, and Anthropic's Claude. Unit tests were created by AI and then reviewed by the researchers.

# Citations

```
@article{Jeffares:2016,
  author = {{Hunt}, Jason A.~S. and {Vasiliev}, Eugene},
  title = {{Evaluating collaboration: The creation of an online tool employing Q methodology}},
  journal = {European Evaluation Society},
  year = 2016,
  volume = 22,
  doi = {10.1016/j.newar.2024.101721},
  url = {https://www.sciencedirect.com/science/article/pii/S1387647324000289}
}

@article{Pearson:2017,
  	url = {https://journals.sagepub.com/doi/10.1177/1356389015624195},
  	Author = {{Pearson}, S. and {Price-Whelan}, A.~M. and {Johnston}, K.~V.},
  	Eprint = {1703.04627},
  	Journal = {ArXiv e-prints},
  	Keywords = {Astrophysics - Astrophysics of Galaxies},
  	Month = mar,
  	Title = {{Evaluating collaboration: The creation of an online tool employing Q methodology}},
  	Year = 2016
}

@book{Binney:2008,
  	url = {http://adsabs.harvard.edu/abs/2008gady.book.....B},
  	Author = {{Binney}, J. and {Tremaine}, S.},
  	Booktitle = {Galactic Dynamics: Second Edition, by James Binney and Scott Tremaine.~ISBN 978-0-691-13026-2 (HB).~Published by Princeton University Press, Princeton, NJ USA, 2008.},
  	Publisher = {Princeton University Press},
  	Title = {{Galactic Dynamics: Second Edition}},
  	Year = 2008
}

@article{gaia,
    author = {{Gaia Collaboration}},
    title = "{The Gaia mission}",
    journal = {Astronomy and Astrophysics},
    archivePrefix = "arXiv",
    eprint = {1609.04153},
    primaryClass = "astro-ph.IM",
    keywords = {space vehicles: instruments, Galaxy: structure, astrometry, parallaxes, proper motions, telescopes},
    year = 2016,
    month = nov,
    volume = 595,
    doi = {10.1051/0004-6361/201629272},
    url = {http://adsabs.harvard.edu/abs/2016A%26A...595A...1G},
}

@article{astropy,
    author = {{Astropy Collaboration}},
    title = "{Astropy: A community Python package for astronomy}",
    journal = {Astronomy and Astrophysics},
    archivePrefix = "arXiv",
    eprint = {1307.6212},
    primaryClass = "astro-ph.IM",
    keywords = {methods: data analysis, methods: miscellaneous, virtual observatory tools},
    year = 2013,
    month = oct,
    volume = 558,
    doi = {10.1051/0004-6361/201322068},
    url = {http://adsabs.harvard.edu/abs/2013A%26A...558A..33A}
}


@misc{EQ Web Sort,
  author = {S. Banasick},
  title = {EQ Web Sort},
  year = {2020},
  publisher = {GitHub},
  journal = {GitHub repository},
  url = {https://github.com/arfon/fidgit}
}
```
