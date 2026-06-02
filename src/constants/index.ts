import { Settings, Palette, Database, Lock, Rocket, Mail } from 'lucide-react';
import { GithubLogo, LinkedinLogo } from 'phosphor-react';
import kietImg from '../assets/kiet.jpg';

const TECH_STACK_CORE = [
  { name: 'JavaScript', slug: 'javascript' },
  { name: 'TypeScript', slug: 'typescript' },
  { name: 'Python', slug: 'python' },
  { name: 'C++', slug: 'cplusplus' },
  { name: 'C#', slug: 'dotnet' },
  { name: 'React', slug: 'react' },
  { name: 'Next.js', slug: 'nextdotjs' },
  { name: 'PHP', slug: 'php' },
  { name: 'Laravel', slug: 'laravel' },
  { name: 'MongoDB', slug: 'mongodb' },
  { name: 'PostgreSQL', slug: 'postgresql' },
  { name: 'Redis', slug: 'redis' },
  { name: 'Docker', slug: 'docker' },
  { name: 'Kubernetes', slug: 'kubernetes' },
  { name: 'Jenkins', slug: 'jenkins' },
  { name: 'Prometheus', slug: 'prometheus' },
  { name: 'Grafana', slug: 'grafana' },
  { name: 'Loki', slug: 'grafanaloki' },
  { name: 'Nginx', slug: 'nginx' },
  { name: 'Git', slug: 'git' }
];

const CERTIFICATES_SHARED = [
  { id: 1, title: 'Basic of Cloud Compute', organization: 'Google', year: '2025' },
  { id: 2, title: 'Cloud Computing Fundemental', organization: 'Google', year: '2025' },
  { id: 3, title: 'Getting Started with DevOps on AWS', organization: 'AWS', year: '2025' },
  { id: 4, title: 'AI Boost Bite: Your Personal AI Study Partner', organization: 'Google', year: '2025' },
  { id: 5, title: 'AI Boost Bite: Presentation Script with Gemini', organization: 'Google', year: '2025' },
  { id: 6, title: 'AI Boost Bite: Project Notebooks', organization: 'Google', year: '2025' },
  { id: 7, title: 'Gemini Certified Student', organization: 'Google', year: '2025' },
  { id: 8, title: 'Hackathon Consolation Prize - Open Source Track 2025', organization: 'National IT Club', year: '2025' },
];

export const CONTACT_DATA = {
  email: 'kiettuanvocao2005@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/omokiet', icon: GithubLogo },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/võ-tuấn-kiệt-cao-a00160405/', icon: LinkedinLogo },
    { label: 'Email', url: 'mailto:kiettuanvocao2005@gmail.com', icon: Mail },
  ],
};

export const getTranslations = (lang: 'vi' | 'en') => {
  const isVi = lang === 'vi';
  
  return {
    STATIC: {
      systemOnline: isVi ? 'Hệ thống trực tuyến' : 'System Online',
      building: isVi ? 'XÂY DỰNG' : 'BUILDING',
      scalable: isVi ? 'HỆ THỐNG' : 'SCALABLE',
      systems: isVi ? 'MỞ RỘNG.' : 'SYSTEMS.',
      iam: isVi ? 'Tôi là' : 'I am',
      deploymentsBtn: isVi ? 'Dự án' : 'Deployments',
      contactBtn: isVi ? 'Liên hệ' : 'Initialize Contact',
      loadingInfra: 'Loading infrastructure...',
      protocolsOk: 'Core protocols established',
      dbOk: 'Database clusters connected',
      securityOk: 'Security layers active',
      year: isVi ? 'Năm' : 'Year',
      gpaPrefix: isVi ? 'Điểm trung bình' : 'GPA',
      
      aboutLabel: isVi ? '01 // Kiến trúc sư' : '01 // The Architect',
      aboutTitle1: isVi ? 'Kỹ thuật' : 'Engineering',
      aboutTitle2: isVi ? 'độ chính xác.' : 'precision.',
      aboutWith: isVi ? 'với' : 'with',
      coreStrengths: isVi ? 'Điểm mạnh cốt lõi' : 'Core Strengths',
      educationLbl: isVi ? 'Học vấn' : 'Education',
      majorLbl: isVi ? 'Chuyên ngành' : 'Major',
      
      skillsLabel: isVi ? '02 // Năng lực' : '02 // Competencies',
      skillsTitle1: isVi ? 'Khả năng' : 'Technical',
      skillsTitle2: isVi ? 'Kỹ thuật.' : 'Capabilities.',
      
      techLabel: isVi ? '03 // Hệ sinh thái' : '03 // Ecosystem',
      techTitle1: isVi ? 'Hệ thống' : 'The',
      techTitle2: isVi ? 'Công nghệ.' : 'Stack.',
      techDesc: isVi ? 'Một hệ sinh thái các công cụ và framework hiện đại được thiết kế cho quy mô và hiệu suất.' : 'An ecosystem of modern tools and frameworks engineered for scale and performance.',
      
      projectsLabel: isVi ? '04 // Dự án tham gia' : '04 // Participated Projects',
      projectsTitle1: isVi ? 'Dự án' : 'Participated',
      projectsTitle2: isVi ? 'Tham gia.' : 'Projects.',
      visitSite: isVi ? 'Truy cập Website' : 'Visit Site',
      inProgress: isVi ? 'Đang tiến hành' : 'In Progress',
      
      certLabel: isVi ? '05 // Giải thưởng' : '05 // Accolades',
      certTitle1: isVi ? 'Xác thực' : 'Continuous',
      certTitle2: isVi ? 'Liên tục.' : 'Validation.',
    },
    USER_INFO: {
      name: 'Cao Võ Tuấn Kiệt',
      nickname: 'kietcvt',
      avatar: kietImg,
      status: isVi ? 'Đang học hỏi...' : 'Learning...',
      headline: isVi ? 'Xin chào, tôi là' : 'Hello, I am',
      gpa: '3.11',
      year: '3',
      passions: 'DevOps | Cloud | Security | Database',
      full_name: 'Cao Võ Tuấn Kiệt',
      role_desc: isVi 
        ? 'Sinh viên năm 3 | Công nghệ Thông tin' 
        : 'Junior Student | Information Technology',
      about_text: isVi 
        ? 'Hiện tại, tôi đang là sinh viên năm 3 chuyên ngành Công nghệ thông tin tại Trường Đại học Sư phạm TP.HCM. Với niềm đam mê mãnh liệt dành cho thiết kế hạ tầng và bảo mật.'
        : 'I am currently a junior majoring in Information Technology at Ho Chi Minh City University of Education. With a strong passion for infrastructure design and security.',
      about_strengths: isVi
        ? 'Có khả năng tự học tốt, tư duy logic nhạy bén và sự tỉ mỉ trong việc thiết kế hạ tầng. Tôi yêu thích Công nghệ, đặc biệt là về bảo mật và tự động hóa, tôi luôn tìm cách để có thể đảm bảo được 2 vấn đề này trong các dự án của mình.'
        : 'Strong self-learning ability, sharp logical thinking, and meticulousness in infrastructure design. I love Technology, especially security and automation, and always strive to ensure these two aspects in my projects.',
      education: isVi ? 'Đại học Sư phạm TP.HCM 2023-2027' : 'Ho Chi Minh City University of Education 2023-2027',
      major: 'Fullstack Development / Database Designer/ DevOps Engineer',
      languages: 'C++, C#, Python, JS, TS',
    },
    NAV_LINKS: [
      { label: isVi ? 'Giới thiệu' : 'About', href: '#about' },
      { label: isVi ? 'Kỹ năng' : 'Skills', href: '#skills' },
      { label: isVi ? 'Dự án' : 'Projects', href: '#projects' },
      { label: isVi ? 'Chứng chỉ' : 'Certificates', href: '#certificates'},
    ],
    SKILLS_DATA: [
      {
        id: 1,
        title: 'Backend Engineering',
        description: isVi 
          ? 'Xây dựng hệ thống RESTful API hiệu năng cao với xác thực JWT, tích hợp cổng thanh toán trực tuyến, quản lý bộ nhớ đệm (caching) và tối ưu hóa hiệu suất truy vấn dữ liệu phức tạp.'
          : 'Build high-performance RESTful APIs with JWT authentication, integrate online payment gateways, manage caching, and optimize complex data query performance.',
        icon: Settings,
        tags: ['NextJS', 'FastAPI', 'Node.js', 'PostgreSQL', 'Python'],
      },
      {
        id: 2,
        title: 'Frontend Development',
        description: isVi
          ? 'Phát triển giao diện người dùng (UI/UX) hiện đại, tương thích hoàn hảo trên đa thiết bị, quản lý trạng thái ứng dụng đồng bộ và tối ưu hóa tốc độ tải trang phía Client-side.'
          : 'Develop modern user interfaces (UI/UX), perfectly compatible across devices, manage synchronized application state, and optimize client-side page load speed.',
        icon: Palette,
        tags: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Material-UI'],
      },
      {
        id: 3,
        title: 'Database & ORM',
        description: isVi
          ? 'Thiết kế và chuẩn hóa mô hình dữ liệu quan hệ và phi quan hệ, viết các truy vấn SQL tối ưu và quản lý cấu trúc schema linh hoạt thông qua các thư viện ORM mạnh mẽ.'
          : 'Design and normalize relational and non-relational data models, write optimized SQL queries, and manage flexible schema structures through powerful ORM libraries.',
        icon: Database,
        tags: ['PostgreSQL', 'MongoDB', 'Redis', 'SQL Server', 'MySQL','Neo4J','SQLAlchemy'],
      },
      {
        id: 4,
        title: 'Auth & Security',
        description: isVi
          ? 'Triển khai hệ thống xác thực bảo mật đa tầng, quản lý phân quyền người dùng chi tiết (RBAC), bảo vệ định tuyến API và áp dụng các tiêu chuẩn bảo mật Web OWASP.'
          : 'Implement multi-layer secure authentication systems, manage detailed role-based access control (RBAC), protect API routing, and apply OWASP Web security standards.',
        icon: Lock,
        tags: ['JWT', 'RBAC', 'OAuth2', 'Security'],
      },
      {
        id: 5,
        title: 'DevOps & Tools',
        description: isVi
          ? 'Đóng gói ứng dụng bằng Docker, thiết lập quy trình tự động hóa triển khai, quản lý hạ tầng mã nguồn chuyên nghiệp và tối ưu hóa quy trình release sản phẩm.'
          : 'Containerize applications with Docker, set up automated deployment pipelines, professionally manage source code infrastructure, and optimize the product release process.',
        icon: Rocket,
        tags: ['Docker', 'Kubernetes', 'Jenkins', 'Prometheus', 'Grafana', 'Loki', 'Nginx', 'Git', 'GitHub Actions', 'CI/CD'],
      },
    ],
    TECH_STACK: TECH_STACK_CORE,
    PROJECTS_DATA: [
      {
        id: 1,
        title: 'Vul-Scanner',
        category: 'Security',
        subtitle: 'VULNERABILITY SCANNER',
        description: isVi
          ? 'Hệ thống quét lỗ hổng bảo mật toàn diện: rà soát cổng mạng (port scanning), kiểm tra chứng chỉ SSL/TLS, đánh giá cấu hình header bảo mật, quét thư mục ẩn và tự động tìm kiếm tên miền phụ (subdomain) cho website.'
          : 'Comprehensive security vulnerability scanning system: port scanning, SSL/TLS certificate checking, security header configuration assessment, hidden directory scanning, and automated subdomain discovery for websites.',
        image: '/Porfolio-page/Vul-scanner.png',
        tags: ['Python', 'Nmap', 'Docker'],
        link: 'https://vul-scanner.onrender.com',
        github: 'https://github.com/omokiet/Vul-scanner.git',
        status: 'completed'
      },
      {
        id: 2,
        title: 'TodoApp',
        category: 'Web',
        subtitle: 'TASK MANAGER',
        description: isVi
          ? 'Ứng dụng quản lý công việc và thời gian cá nhân với giao diện trực quan, hỗ trợ phân loại mức độ ưu tiên, theo dõi tiến độ và tối ưu hóa hiệu suất làm việc hàng ngày.'
          : 'Personal time and task management application with an intuitive interface, supporting priority classification, progress tracking, and daily workflow optimization.',
        image: 'https://images.unsplash.com/photo-1540350394557-8d14678e7f91?q=80&w=2064&auto=format&fit=crop',
        tags: ['React', 'Node.js', 'MongoDB'],
        link: '#',
        github: '#',
        status: 'completed'
      },
      {
        id: 3,
        title: 'Coffee Manager',
        category: 'Web',
        subtitle: 'COFFEE SHOP MANAGEMENT',
        description: isVi
          ? 'Giải pháp quản lý quán cà phê hiện đại: điều hành nhân sự, kiểm soát kho hàng và sản phẩm, xử lý đơn hàng thời gian thực, tích hợp hệ thống báo cáo doanh thu và chăm sóc khách hàng.'
          : 'Modern coffee shop management solution: human resources operation, inventory and product control, real-time order processing, integrated revenue reporting, and customer care system.',
        image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop',
        tags: ['FastAPI', 'React', 'PostgreSQL'],
        link: '',
        github: 'https://github.com/MrT223/Coffee-Manager.git',
        status: 'completed'
      },
      {
        id: 4,
        title: 'HCMUE Youth Portal',
        category: 'Web',
        subtitle: 'HCMUE YOUTH PORTAL',
        description: isVi
          ? 'Giải pháp quản lý hoạt động Đoàn trường Đại học Sư phạm TP.HCM dành riêng cho văn phòng Đoàn/Hội. Hệ thống hỗ trợ Văn phòng Đoàn/Hội quản lý các nghiệp vụ tình nguyện, mượn phòng, báo cáo tổng quan và phân quyền.'
          : 'Youth Union activity management solution specifically for the Youth Union/Association Office. The system supports managing volunteer days, room borrowing, integrated overview reporting, and role-based access control.',
        image: '/Porfolio-page/UI Web Portal.png',
        tags: ['FastAPI', 'React', 'PostgreSQL'],
        link: 'https://youth.hcmue.edu.vn',
        github: '',
        status: 'completed'
      },
      {
        id: 5,
        title: 'HEMIS HCMUE',
        category: 'Web System',
        subtitle: 'UNIVERSITY HEMIS',
        description: isVi
          ? 'Hệ thống Cơ sở dữ liệu Giáo dục đại học (HEMIS) cho Đại học Sư phạm Thành phố Hồ Chí Minh. Hỗ trợ lưu trữ, quản lý và báo cáo dữ liệu hoạt động toàn trường.'
          : 'Higher Education Management Information System (HEMIS) for Ho Chi Minh City University of Education. Supports storing, managing, and reporting university-wide operational data.',
        image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=2070&auto=format&fit=crop',
        tags: ['PostgreSQL', 'FastAPI', 'React'],
        link: '',
        github: '',
        status: 'in-progress'
      },
      {
        id: 6,
        title: 'Legal Chatbot (Nghị định 116)',
        category: 'AI / Chatbot',
        subtitle: 'LEGAL ASSISTANT',
        description: isVi
          ? 'Chatbot hỗ trợ hỏi đáp tự động các thông tin về Nghị định 116 dành cho Sinh viên Sư phạm, giúp tra cứu quyền lợi và nghĩa vụ một cách nhanh chóng và chính xác.'
          : 'Automated Q&A Chatbot providing information about Decree 116 for Education Students, helping to look up rights and obligations quickly and accurately.',
        image: '/Porfolio-page/ChatbotPhapLuat.png',
        tags: ['React', 'FastAPI', 'Nginx', 'Docker', 'MongoDB'],
        link: '',
        github: '',
        status: 'completed'
      },
      {
        id: 7,
        title: 'An Giang Youth Volunteer Management',
        category: 'Web System',
        subtitle: 'VOLUNTEER PORTAL',
        description: isVi
          ? 'Hệ thống Quản lý tình nguyện cho Tỉnh đoàn An Giang. Hỗ trợ tổ chức chiến dịch, quản lý hồ sơ tình nguyện viên, đánh giá và ghi nhận thành tích hoạt động số hóa.'
          : 'Volunteer Management System for An Giang Provincial Youth Union. Supports organizing campaigns, managing volunteer profiles, and digitizing performance evaluations.',
        image: '/Porfolio-page/angiang.jpg',
        tags: ['MongoDB', 'FastAPI', 'MinIO', 'React', 'Docker'],
        link: '',
        github: '',
        status: 'in-progress'
      },
      {
        id: 8,
        title: 'HCMUE Postgraduate Admission',
        category: 'Web System',
        subtitle: 'ADMISSION REGISTRATION',
        description: isVi
          ? 'Website Đăng ký tuyển sinh Sau đại học cho Đại học Sư phạm Thành phố Hồ Chí Minh. Hệ thống xử lý hồ sơ đăng ký dự thi, thanh toán lệ phí trực tuyến và quản lý quy trình tuyển sinh.'
          : 'Postgraduate Admission Registration Portal for Ho Chi Minh City University of Education. Processes applications, online fee payments, and manages the entire admission workflow.',
        image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=2070&auto=format&fit=crop',
        tags: ['FastAPI', 'PostgreSQL', 'React', 'Docker'],
        link: '',
        github: '',
        status: 'in-progress'
      }
    ],
    CERTIFICATES_DATA: CERTIFICATES_SHARED
  };
};
