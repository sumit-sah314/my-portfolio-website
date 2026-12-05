<!--
Sumit Sah's CV, copied from assets/Sumit_Sah_CV.docx (2-page CV, Dec 2026).
When the CV changes, update this file, then run:  npm run build-index  and  npm run deploy
Each "## " heading becomes one searchable chunk.
-->

## Contact and links
Sumit Sah is based in San Marcos, Texas.
Email: sahsumit.dsml@gmail.com
LinkedIn: https://linkedin.com/in/sumit-sah-4a487622b
GitHub: https://github.com/sumit-sah314
Portfolio: https://sumit-sah314.github.io/my-portfolio-website/

## Research interests
Machine learning, numerical optimization, distributionally robust optimization, scientific computing, robust and trustworthy AI, and LLM agents.

## Education
Texas State University, Honors College, San Marcos, TX. Expected graduation: May 2027.
B.S. double major in Applied Mathematics and Computer Science. GPA: 3.83/4.00.
Coursework: Linear Algebra, Numerical Analysis, Probability & Statistics, Machine Learning, Computer Vision, Data Structures & Algorithms, Real Analysis.
Academic distinction: Outstanding Undergraduate Student Award, President's Honor Scholarship, President's List (5 semesters).

## Research: adversarial robustness of AI web agents
Undergraduate Research Assistant, Department of Mathematics and Computer Science, Texas State University, Apr 2025 – Present. Advisor: Dr. Jeremiah Birrell. With University of Arizona collaborators; $1,000 research funding.
- Studies whether AI web agents can be tricked by dark patterns: deceptive page designs such as a cookie banner that steers the agent to click "Accept All" when it was told to reject.
- Built a Playwright + Qwen2.5-VL testing pipeline with batched GPU inference that runs agents on manipulated pages and records exactly which element they click.
- Compared black-box attacks when only the agent's final click is visible: NES failed because its gradient estimates were zero, while a small surrogate model trained on 100 queries fooled 54 of 71 attackable inputs at a median of 8 queries, about 11x fewer than random search (91).
- Now testing open vision-language models as stand-ins for closed agents; work planned for SIAM 2027.

## Research: optimal transport-based robust regression
Undergraduate research with Dr. Jeremiah Birrell at Texas State University; $500 research funding.
- Used optimal transport duality to derive a robust regression that reduces to a simple penalized regression.
- Benchmarked it against OLS, ridge, and lasso under label noise, outliers, distribution shift, and sparsity; it was the most robust to outliers, while lasso stayed stronger on sparse problems.
- Sparsity appeared only when the transport cost induced an L1 penalty, as the theory predicts.
- Presented as a poster, "Optimal Transport-Based Robust Regression," at the Texas State Undergraduate Research Conference, April 2026, and as an invited DEAM Seminar talk.

## Experience: Machine Learning Engineering Intern at Microsoft
Microsoft Corporation, ODSP-DEEDS team, Redmond, WA. May 2026 – Aug 2026.
- Built vectorless RAG prototypes for Copilot (PageIndex, Karpathy's LLM Wiki) over 1,600+ Gates Foundation documents.
- Raised Recall@5 from 68% to 96% over Copilot's vector-search baseline through failure analysis and query optimization, while weighing accuracy against latency and LLM calls.
- Built an automated LLM-as-a-judge evaluation with assertion checklists that raised response quality from 70% to 89% and completeness from 86% to 100%.
- Explored query generation, query reformulation, and hierarchical summarization for long, complex enterprise documents.

## Experience: Data Analysis & Visualization Assistant at Texas State University Libraries
Research & Data Services, University Libraries, Texas State University, San Marcos, TX. Sep 2025 – Present.
- Built Python tools to clean metadata and analyze engagement across 231 research datasets via the Dataverse API.
- Leads Python and R workshops and one-on-one consultations for students and faculty on data analysis and visualization.
- Helps run university-wide Datathons and analyzes participants' pre- and post-event feedback.

## Publications and presentations
- Sah, S. (2022). "Recurring Polygons Theorem: To Study Reoccurrence of Polygons on Drawing Perpendicular Lines to Each Side Passing Through Vertices and Find Their Dimensions." International Journal of Multidisciplinary and Current Educational Research, 4(1), 164–167. Sole author.
- Poster: "Optimal Transport-Based Robust Regression," Texas State Undergraduate Research Conference, April 2026.

## Invited talks
- "Connecting the Dots: The Math You Need for Careers in AI, ML & Software Engineering," GDG on Campus, Texas State, October 2026. Covered the math behind AI systems and lessons from his Microsoft internship.
- "Data Analysis and Visualization in Python," DataSpace, University Libraries, Texas State, September 2026.
- "Robust Training using Optimal Transport," DEAM Seminar, Department of Mathematics, Texas State University, April 2026.
- "A Beautiful Piece of Math: From Vector Addition Puzzle to Euler's Formula," Talk Math 2 Me, Texas State, March 2025.

## Honors, awards and funding
- Outstanding Undergraduate Student Award, Department of Mathematics, 2026 (sole recipient).
- President's Honor Scholarship, Texas State University: merit award of $48,000 over four years.
- Merry Kone FitzPatrick Endowed Scholarship, Honors College: $4,000 per year.
- Honors College Undergraduate Research Fellowship: $1,000 for web agent research.
- PyTorch Conference North America Scholar, San Jose, CA, 2026.
- MAA Texas Section Calculus Bowl: 3rd place among 25 university teams across Texas.
- Integration Bee Champion, Texas State University, 2024.
- TXST Datathon 2025: 2nd runner-up.
- University award nominee: Rising Star Award; TSUS Regents' Award.

## Leadership and involvement
- President, Math Club, Texas State University (2025 – present): leads a 100+ member organization with a six-member officer team; organizes faculty and AI talks, workshops, problem-solving nights, Calculus Bee, Pi Day, and university visits.
- Tech Lead, Google Developer Groups on Campus, Texas State University (2025 – present): leads workshops on software engineering, AI/ML, and developer tools, and mentors peers on their projects.
- STEM Tutor, TRIO and Veterans Upward Bound, Texas State University (2024 – 2025): tutored first-generation college students and veterans in math and science.
- STEM Educator & Content Creator, Intuimation (2023 – present): created 30+ mathematics and AI explainer videos with Manim, reaching 1.1K+ YouTube subscribers, 50K+ YouTube views, 6K+ Instagram followers, and over 1M Instagram views.

## Volunteering and memberships
- Volunteer, Julia Robinson Mathematics Festival, San Marcos Public Library (with SIAM at Texas State), April 2026: helped run a hands-on math festival for K–12 students.
- Volunteer, GIS Day: Discovering GeoAI in the World of GIS, Alkek Library, Texas State University, November 2026.
- Professional memberships: SIAM, IEEE, ACM.

## Project: Neural Networks from Scratch
Python, NumPy, PyTorch.
- Built MLPs, CNNs (im2col convolution), and four optimizers from scratch in NumPy, matching PyTorch's best test accuracy within 0.2 percentage points.
- Profiled speed, memory, and FLOPs on Apple M4; about 80% of CNN runtime went to moving data, not arithmetic.

## Project: Semantic Segmentation with U-Net
PyTorch Lightning, Optuna.
- Trained a ResNet18-based U-Net on Oxford-IIIT Pet (7,349 images); a 10-trial Optuna search raised validation IoU from 0.903 to 0.939 (0.941 on held-out test).
- Found missing labels during error analysis, wrote a script to flag them, and reported them to the dataset authors.

## Project: Optimizer Behavior on a Nonconvex Loss Landscape
Python course project, Sep 2026.
- Compared SGD, Adam, and RMSprop from easy, medium, and flat-region starts on a 2-D nonconvex surface; from the flat region, only Adam and RMSprop reached the global minimum in 10,000 iterations.
- Plotted 3-D and contour trajectories; all three optimizers got trapped in a local minimum when started near one.

## Project: AI-Powered Study Assistant
Tech: React, Flask, Firebase, OpenAI API, Qdrant. GitHub: https://github.com/sumit-sah314/ai-study-tool-repository
- Built an AI-powered study platform that generates quizzes from course notes, identifies weak topics, and tracks learning progress.
- Designed a semantic retrieval pipeline with Qdrant vector search to surface relevant course-note context before quiz generation.

## Project: RateMyProfessor Bias Analysis (TXST Datathon 2025)
GitHub: https://github.com/sumit-sah314/professor-rating-bias-analysis
- Analyzed 20K+ RateMyProfessor reviews with Python and Pandas to identify grading, sampling, and representation biases in student evaluations; placed 2nd runner-up.

## Skills
- Scientific computing & optimization: NumPy, SciPy, CVXPY, Pandas, numerical optimization, statistical modeling.
- Machine learning: PyTorch, scikit-learn, Hugging Face Transformers, PEFT, LLM evaluation, RAG, LangChain, Qdrant.
- Programming: Python, R, MATLAB, C, C++, Java, SQL.
- Tools: Git, Linux, Docker, Jupyter, Playwright, LaTeX, Manim.
