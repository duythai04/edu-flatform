import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Home,
  LayoutGrid,
  Menu,
  Users,
  X,
} from "lucide-react";

import "./LandingPage.scss";

const navItems = [
  {
    label: "Tính năng",
    href: "#features",
  },
  {
    label: "Trải nghiệm",
    href: "#experience",
  },
  {
    label: "Giáo viên & Học sinh",
    href: "#roles",
  },
];

const features = [
  {
    icon: BookOpen,
    color: "purple",
    title: "Quản lý lớp học",
    description:
      "Tạo lớp, chia sẻ mã tham gia và quản lý thành viên trong cùng một không gian.",
  },
  {
    icon: ClipboardList,
    color: "blue",
    title: "Bài tập & tài liệu",
    description:
      "Giao bài, đính kèm tài liệu, đặt hạn nộp và nhận bài làm trực tuyến.",
  },
  {
    icon: CheckCircle2,
    color: "green",
    title: "Chấm điểm & phản hồi",
    description:
      "Theo dõi bài đã nộp, đánh giá kết quả và gửi nhận xét cho từng học sinh.",
  },
  {
    icon: Bell,
    color: "orange",
    title: "Thông báo lớp học",
    description: "Cập nhật thông báo, bài tập mới và các hạn nộp quan trọng.",
  },
];

const roles = [
  {
    icon: GraduationCap,
    type: "teacher",
    title: "Dành cho giáo viên",
    description: "Dành nhiều thời gian hơn cho việc giảng dạy.",
    items: [
      "Tạo lớp học với banner riêng",
      "Giao bài và chia sẻ tài liệu",
      "Quản lý bài nộp, điểm số và nhận xét",
    ],
    action: "Bắt đầu giảng dạy",
  },
  {
    icon: Users,
    type: "student",
    title: "Dành cho học sinh",
    description: "Làm chủ quá trình học tập của chính bạn.",
    items: [
      "Tham gia lớp học bằng mã lớp",
      "Theo dõi và nộp bài tập trực tuyến",
      "Xem điểm, nhận phản hồi từ giáo viên",
    ],
    action: "Bắt đầu học tập",
  },
];

function Brand() {
  return (
    <Link to="/" className="cn-brand">
      <span className="cn-brand-mark">
        <GraduationCap size={23} />
      </span>

      <span>
        Class<span>Nova</span>
      </span>
    </Link>
  );
}

function WorkspacePreview() {
  const classes = [
    {
      name: "Lập trình hướng đối tượng",
      code: "OOP",
      color: "purple",
      desc: "Khoa học máy tính",
    },
    {
      name: "Cơ sở dữ liệu",
      code: "SQL",
      color: "blue",
      desc: "Hệ quản trị dữ liệu",
    },
    {
      name: "Xác suất thống kê",
      code: "STAT",
      color: "green",
      desc: "Toán ứng dụng",
    },
  ];

  return (
    <div className="cn-preview" aria-label="Minh họa giao diện ClassNova">
      <div className="cn-preview-top">
        <div className="cn-window-dots">
          <i />
          <i />
          <i />
        </div>

        <span>classnova.io.vn</span>

        <span className="cn-preview-lock">
          <Check size={13} />
        </span>
      </div>

      <div className="cn-preview-layout">
        <aside className="cn-preview-sidebar">
          <div className="cn-mini-brand">
            <GraduationCap size={21} />
            ClassNova
          </div>

          <span className="cn-preview-nav active">
            <Home size={15} />
            Trang chủ
          </span>

          <span className="cn-preview-nav">
            <Bell size={15} />
            Thông báo
          </span>

          <span className="cn-preview-nav">
            <BookOpen size={15} />
            Lớp học
          </span>

          <span className="cn-preview-nav">
            <ClipboardList size={15} />
            Bài tập
          </span>
        </aside>

        <div className="cn-preview-main">
          <div className="cn-preview-heading">
            <div>
              <small>Không gian học tập</small>
              <h3>Lớp học của tôi</h3>
            </div>

            <span className="cn-preview-avatar">
              <Users size={18} />
            </span>
          </div>

          <div className="cn-mini-classes">
            {classes.map((item) => (
              <div className="cn-mini-class" key={item.code}>
                <div className={`cn-mini-cover ${item.color}`}>
                  <BookOpen size={25} />
                  <span>{item.code}</span>
                </div>

                <div className="cn-mini-info">
                  <strong>{item.name}</strong>
                  <small>{item.desc}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="cn-preview-task">
            <h4>Bài tập sắp đến hạn</h4>

            <div>
              <span className="cn-task-icon">
                <ClipboardList size={19} />
              </span>

              <span>
                <strong>Bài tập tuần 3</strong>
                <small>Lập trình hướng đối tượng</small>
              </span>

              <span className="cn-task-due">
                <Clock size={12} />
                23:59
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="cn-preview-caption">Minh họa giao diện ClassNova</p>
    </div>
  );
}

export default function LandingPage({
  loginPath = "/login",
  registerPath = "/register",
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const heroImage = `${import.meta.env.BASE_URL}classnova/hero.webp`;

  return (
    <div className="cn-landing">
      {/* header */}
      <header className="cn-header">
        <div className="cn-wrap cn-header-inner">
          <Brand />

          <button
            type="button"
            className="cn-menu-btn"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={menuOpen}
            aria-controls="cn-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <nav
            id="cn-navigation"
            className={`cn-navigation${menuOpen ? " open" : ""}`}
            aria-label="Điều hướng"
          >
            {navItems.map(({ label, href }) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}

            <div className="cn-header-actions">
              <Link to={loginPath} className="cn-btn cn-btn--quiet">
                Đăng nhập
              </Link>

              <Link to={registerPath} className="cn-btn cn-btn--primary">
                Bắt đầu ngay
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="cn-hero">
          <div className="cn-wrap cn-hero-grid">
            <div className="cn-hero-content">
              <p className="cn-kicker">
                <span />
                Nền tảng học tập trực tuyến
              </p>

              <h1>
                Nơi tri thức
                <br />
                <em>tỏa sáng.</em>
              </h1>

              <p className="cn-hero-description">
                Kết nối giáo viên và học sinh trong một không gian học tập số
                hiện đại. Quản lý lớp, giao bài và theo dõi kết quả học tập dễ
                dàng hơn mỗi ngày.
              </p>

              <div className="cn-hero-actions">
                <Link
                  to={registerPath}
                  className="cn-btn cn-btn--primary cn-btn--large"
                >
                  Khám phá ClassNova
                  <ArrowRight size={19} />
                </Link>

                <Link
                  to={loginPath}
                  className="cn-btn cn-btn--outline cn-btn--large"
                >
                  Đăng nhập
                </Link>
              </div>

              <div className="cn-hero-benefits">
                <span>
                  <CheckCircle2 size={17} />
                  Cho giáo viên và học sinh
                </span>

                <span>
                  <CheckCircle2 size={17} />
                  Truy cập đa thiết bị
                </span>
              </div>
            </div>

            <div className="cn-hero-visual">
              <div className="cn-photo-frame">
                <img
                  src={heroImage}
                  alt="Hai sinh viên cùng học tập trong thư viện"
                  width="1200"
                  height="900"
                  fetchPriority="high"
                />
              </div>

              <div className="cn-float cn-float--class" aria-hidden="true">
                <span className="cn-float-icon purple">
                  <BookOpen size={22} />
                </span>

                <div>
                  <small>Lớp học trực tuyến</small>
                  <strong>Lập trình hướng đối tượng</strong>
                </div>
              </div>

              <div className="cn-float cn-float--success" aria-hidden="true">
                <span className="cn-float-icon green">
                  <CheckCircle2 size={23} />
                </span>

                <div>
                  <strong>Nộp bài thành công</strong>
                  <small>Bài tập đã được ghi nhận</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* features */}
        <section className="cn-section cn-features" id="features">
          <div className="cn-wrap">
            <div className="cn-section-heading">
              <h2>
                Mọi thứ bạn cần cho <span>lớp học số.</span>
              </h2>

              <p>
                Đơn giản hóa việc giảng dạy và học tập với các công cụ được kết
                nối trong một nền tảng.
              </p>
            </div>

            <div className="cn-feature-grid">
              {features.map(({ icon: Icon, color, title, description }) => (
                <article className="cn-feature-card" key={title}>
                  <span className={`cn-feature-icon ${color}`}>
                    <Icon size={25} strokeWidth={1.8} />
                  </span>

                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* experience */}
        <section className="cn-section cn-experience" id="experience">
          <div className="cn-wrap cn-experience-grid">
            <div className="cn-experience-text">
              <span className="cn-feature-icon purple">
                <LayoutGrid size={25} />
              </span>

              <h2>
                Tập trung vào
                <br />
                điều quan trọng.
              </h2>

              <p>
                Không cần chuyển qua nhiều ứng dụng để theo dõi bài tập và thông
                báo. ClassNova tập hợp lớp học của bạn trong một giao diện rõ
                ràng.
              </p>

              <ul className="cn-checklist">
                <li>
                  <CheckCircle2 size={20} />
                  Lớp học được sắp xếp trực quan
                </li>

                <li>
                  <CheckCircle2 size={20} />
                  Bài tập và hạn nộp dễ theo dõi
                </li>

                <li>
                  <CheckCircle2 size={20} />
                  Truy cập trên máy tính và điện thoại
                </li>
              </ul>

              <Link to={registerPath} className="cn-text-link">
                Trải nghiệm ngay
                <ArrowRight size={18} />
              </Link>
            </div>

            <WorkspacePreview />
          </div>
        </section>

        {/* roles */}
        <section id="roles" className="cn-section cn-roles">
          <div className="cn-wrap">
            <div className="cn-section-heading">
              <h2>
                Mỗi vai trò, một <span>trải nghiệm riêng.</span>
              </h2>

              <p>Được thiết kế cho cả người dạy và người học.</p>
            </div>

            <div className="cn-role-grid">
              {roles.map(
                ({ icon: Icon, type, title, description, items, action }) => (
                  <article key={type} className={`cn-role-card ${type}`}>
                    <div className="cn-role-icon">
                      <Icon size={32} strokeWidth={1.7} />
                    </div>

                    <h3>{title}</h3>

                    <p>{description}</p>

                    <ul className="cn-checklist">
                      {items.map((item) => (
                        <li key={item}>
                          <CheckCircle2 size={18} />
                          {item}
                        </li>
                      ))}
                    </ul>

                    <Link to={registerPath} className="cn-role-link">
                      {action}
                      <ArrowRight size={18} />
                    </Link>
                  </article>
                ),
              )}
            </div>
          </div>
        </section>

        {/* cta */}
        <section className="cn-cta-section">
          <div className="cn-wrap">
            <div className="cn-cta">
              <div>
                <h2>
                  Sẵn sàng cho lớp học
                  <br />
                  của tương lai?
                </h2>

                <p>Bắt đầu hành trình học tập cùng ClassNova ngay hôm nay.</p>
              </div>

              <Link
                to={registerPath}
                className="cn-btn cn-btn--white cn-btn--large"
              >
                Tạo tài khoản
                <ArrowRight size={19} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* footer */}
      <footer className="cn-footer">
        <div className="cn-wrap cn-footer-inner">
          <div>
            <Brand />
            <p>Nơi tri thức tỏa sáng.</p>
          </div>

          <div className="cn-footer-links">
            {navItems.map(({ label, href }) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}

            <Link to={loginPath}>Đăng nhập</Link>
          </div>

          <small>© {new Date().getFullYear()} ClassNova</small>
        </div>
      </footer>
    </div>
  );
}
