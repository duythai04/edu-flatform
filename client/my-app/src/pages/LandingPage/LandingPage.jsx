import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  CheckCircle2,
  Bell,
  MessageSquare,
  QrCode,
  Check,
  Home,
  Users,
} from "lucide-react";

import "./LandingPage.scss";

const features = [
  {
    icon: BookOpen,
    title: "Quản lý lớp học",
    text: "Tạo lớp, chia sẻ mã tham gia và quản lý thành viên.",
  },
  {
    icon: ClipboardList,
    title: "Bài tập và tài liệu",
    text: "Giao bài, đính kèm tài liệu, đặt hạn nộp và nhận bài trực tuyến.",
  },
  {
    icon: CheckCircle2,
    title: "Chấm điểm",
    text: "Đánh giá bài làm, gửi nhận xét và theo dõi kết quả học tập.",
  },
  {
    icon: Bell,
    title: "Thông báo",
    text: "Cập nhật lịch học, bài tập mới và các thông tin quan trọng từ giáo viên.",
  },
  {
    icon: MessageSquare,
    title: "Trao đổi trong lớp",
    text: "Thảo luận về thông báo, bài tập và các nội dung của lớp học.",
  },
  {
    icon: QrCode,
    title: "Điểm danh QR",
    text: "Mở phiên điểm danh và ghi nhận chuyên cần bằng mã QR.",
  },
];

const roles = [
  {
    name: "Giáo viên",
    icon: BookOpen,
    text: "Tổ chức lớp học và theo dõi quá trình học tập của học sinh.",
    items: [
      "Tạo lớp, quản lý thành viên",
      "Giao bài, chấm điểm và nhận xét",
      "Quản lý các phiên điểm danh",
    ],
    action: "Bắt đầu giảng dạy",
  },
  {
    name: "Học sinh",
    icon: Users,
    text: "Theo dõi hoạt động của lớp và chủ động hoàn thành bài tập.",
    items: [
      "Tham gia lớp bằng mã lớp",
      "Nộp bài, xem điểm và nhận xét",
      "Điểm danh bằng mã QR",
    ],
    action: "Bắt đầu học tập",
  },
];

const steps = [
  ["Đăng ký tài khoản", "Chọn vai trò giáo viên hoặc học sinh."],
  ["Kết nối với lớp học", "Tạo lớp mới hoặc nhập mã lớp từ giáo viên."],
  ["Học tập và giảng dạy", "Tham gia các hoạt động của lớp học."],
];

const questions = [
  [
    "Làm thế nào để tham gia lớp học?",
    "Đăng nhập bằng tài khoản học sinh, chọn Tham gia lớp học và nhập mã lớp do giáo viên cung cấp.",
  ],
  [
    "Có thể điểm danh bằng điện thoại không?",
    "Có. Học sinh đăng nhập bằng trình duyệt điện thoại và quét mã QR khi phiên điểm danh còn hiệu lực.",
  ],
  [
    "Tôi xem điểm và nhận xét ở đâu?",
    "Truy cập bài tập trong lớp học để xem kết quả sau khi giáo viên chấm bài.",
  ],
  [
    "Tôi có cần cài đặt ứng dụng không?",
    "Không. ClassNova hoạt động trên trình duyệt có kết nối Internet.",
  ],
];

// scroll animation
function useScrollReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current;

    if (!root || !("IntersectionObserver" in window)) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const nodes = [...root.querySelectorAll("[data-reveal]")];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          entry.target.classList.remove("cn-reveal-pending");

          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.08,
      },
    );

    nodes.forEach((node) => {
      if (node.getBoundingClientRect().top > window.innerHeight) {
        node.classList.add("cn-reveal-pending");

        observer.observe(node);
      }
    });

    return () => {
      observer.disconnect();

      nodes.forEach((node) => {
        node.classList.remove("cn-reveal-pending");
      });
    };
  }, [rootRef]);
}

// workspace preview
function DashboardPreview() {
  return (
    <figure className="cn-workspace-figure" data-reveal>
      <div className="cn-workspace-window" aria-hidden="true">
        <div className="cn-window-header">
          <strong>ClassNova</strong>

          <span>Không gian lớp học</span>
        </div>

        <div className="cn-window-body">
          <aside className="cn-mini-sidebar">
            <span className="active">
              <Home size={14} />
              Trang chủ
            </span>

            <span>
              <Bell size={14} />
              Thông báo
            </span>

            <span>
              <BookOpen size={14} />
              Lớp học
            </span>
          </aside>

          <div className="cn-window-main">
            <h3>Lớp học của tôi</h3>

            <div className="cn-mini-class">
              <BookOpen size={19} />

              <div>
                <strong>Lập trình hướng đối tượng</strong>

                <small>Khoa học máy tính</small>
              </div>
            </div>

            <div className="cn-mini-class">
              <BookOpen size={19} />

              <div>
                <strong>Cơ sở dữ liệu</strong>

                <small>Bài thực hành SQL</small>
              </div>
            </div>

            <h4>Bài tập gần đây</h4>

            <div className="cn-mini-task">
              <ClipboardList size={17} />

              <span>Bài tập tuần 3</span>

              <span className="cn-mini-status">Cần nộp</span>
            </div>
          </div>
        </div>
      </div>

      <figcaption>Minh họa không gian lớp học trên ClassNova</figcaption>
    </figure>
  );
}

export default function LandingPage({
  loginPath = "/login",
  registerPath = "/register",
}) {
  const rootRef = useRef(null);

  useScrollReveal(rootRef);

  const heroImage = `${import.meta.env.BASE_URL}classnova/hero.webp`;

  return (
    <div className="cn-landing" ref={rootRef} id="top">
      {/* header */}
      <header className="cn-header">
        <div className="cn-wrap cn-header-inner">
          <Link to="/" className="cn-brand">
            <span className="cn-brand-mark" aria-hidden="true">
              C
            </span>

            <span>ClassNova</span>
          </Link>

          <nav className="cn-nav" aria-label="Điều hướng chính">
            <a href="#features">Tính năng</a>

            <a href="#experience">Trải nghiệm</a>

            <a href="#attendance">Điểm danh</a>

            <a href="#guide">Hướng dẫn</a>
          </nav>

          <div className="cn-header-actions">
            <Link to={loginPath} className="cn-login">
              Đăng nhập
            </Link>

            <Link to={registerPath} className="cn-button">
              Đăng ký
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="cn-hero">
          <div className="cn-wrap cn-hero-grid">
            <div className="cn-hero-copy">
              <h1>
                Một không gian cho <em>lớp học của bạn.</em>
              </h1>

              <p>
                ClassNova giúp giáo viên tổ chức lớp học, giao bài, điểm danh và
                theo dõi kết quả. Học sinh có thể tham gia, trao đổi và học tập
                trong cùng một hệ thống.
              </p>

              <div className="cn-actions">
                <Link to={registerPath} className="cn-button cn-button-large">
                  Bắt đầu sử dụng
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to={loginPath}
                  className="cn-button cn-button-outline cn-button-large"
                >
                  Đăng nhập
                </Link>
              </div>

              <a href="#features" className="cn-hero-link">
                Khám phá các chức năng
                <ArrowRight size={15} />
              </a>
            </div>

            <figure className="cn-hero-image">
              <img
                src={heroImage}
                alt="Hai sinh viên cùng trao đổi bài học trong thư viện"
                width="1200"
                height="900"
                fetchPriority="high"
              />
            </figure>
          </div>
        </section>

        {/* features */}
        <section className="cn-wrap cn-section" id="features">
          <div className="cn-section-heading" data-reveal>
            <h2>Công cụ cho mỗi lớp học</h2>

            <p>
              Từ quản lý thành viên đến bài tập và điểm danh, mọi hoạt động được
              tổ chức trong một nền tảng.
            </p>
          </div>

          <div className="cn-feature-grid">
            {features.map(({ icon: Icon, title, text }, index) => (
              <article
                className="cn-feature"
                key={title}
                data-reveal
                style={{
                  "--reveal-delay": `${(index % 3) * 70}ms`,
                }}
              >
                <Icon size={25} strokeWidth={1.6} aria-hidden="true" />

                <h3>{title}</h3>

                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* experience */}
        <section className="cn-experience" id="experience">
          <div className="cn-wrap cn-experience-grid">
            <figure className="cn-experience-image" data-reveal>
              <img
                src={`${import.meta.env.BASE_URL}classnova/classroom.webp`}
                alt="Giáo viên trao đổi bài học cùng sinh viên trong lớp"
                loading="lazy"
                decoding="async"
              />
            </figure>

            <div className="cn-experience-copy" data-reveal>
              <h2>Thông tin lớp học luôn trong tầm tay</h2>

              <p>
                Xem các lớp đang tham gia, thông báo và những bài tập cần hoàn
                thành ngay từ không gian làm việc của bạn.
              </p>

              <ul className="cn-checklist">
                <li>
                  <Check size={17} />
                  Tìm và truy cập lớp học dễ dàng.
                </li>

                <li>
                  <Check size={17} />
                  Theo dõi bài tập và hạn nộp.
                </li>

                <li>
                  <Check size={17} />
                  Nhận thông báo trong lớp học.
                </li>
              </ul>

              <Link to={loginPath} className="cn-text-link">
                Truy cập lớp học
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* attendance */}
        <section className="cn-wrap cn-section" id="attendance">
          <div className="cn-attendance">
            <div className="cn-attendance-copy" data-reveal>
              <QrCode size={40} strokeWidth={1.4} aria-hidden="true" />

              <h2>Điểm danh bằng mã QR</h2>

              <p>
                Giáo viên mở phiên điểm danh cho buổi học. Học sinh thuộc lớp có
                thể ghi nhận sự có mặt khi mã QR còn hiệu lực.
              </p>
            </div>

            <ol className="cn-attendance-steps" data-reveal>
              <li>
                <strong>Mở phiên điểm danh</strong>

                <span>Giáo viên tạo phiên cho lớp học.</span>
              </li>

              <li>
                <strong>Quét mã QR</strong>

                <span>Học sinh đăng nhập và quét mã.</span>
              </li>

              <li>
                <strong>Theo dõi chuyên cần</strong>

                <span>Giáo viên kiểm tra kết quả và đóng phiên.</span>
              </li>
            </ol>
          </div>
        </section>

        {/* roles */}
        <section className="cn-wrap cn-role-section" id="roles">
          <div className="cn-section-heading" data-reveal>
            <h2>Mỗi vai trò, một không gian làm việc</h2>

            <p>ClassNova hỗ trợ hoạt động của cả giáo viên và học sinh.</p>
          </div>

          <div className="cn-role-grid">
            {roles.map(({ name, icon: Icon, text, items, action }) => (
              <article className="cn-role" data-reveal key={name}>
                <Icon size={30} strokeWidth={1.5} aria-hidden="true" />

                <h3>{name}</h3>

                <p>{text}</p>

                <ul className="cn-checklist">
                  {items.map((item) => (
                    <li key={item}>
                      <Check size={17} />
                      {item}
                    </li>
                  ))}
                </ul>

                <Link to={registerPath} className="cn-text-link">
                  {action}

                  <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* guides and faq */}
        <div className="cn-wrap cn-resources">
          <section id="guide" data-reveal>
            <h2>Hướng dẫn bắt đầu</h2>

            <ol className="cn-guide-list">
              {steps.map(([title, text]) => (
                <li key={title}>
                  <h3>{title}</h3>

                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="faq" data-reveal>
            <h2>Câu hỏi thường gặp</h2>

            <div className="cn-faq">
              {questions.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>

                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* registration */}
        <section className="cn-registration" data-reveal>
          <div className="cn-wrap cn-registration-inner">
            <div>
              <h2>Bắt đầu với ClassNova</h2>

              <p>Tạo tài khoản để tổ chức hoặc tham gia lớp học của bạn.</p>
            </div>

            <Link to={registerPath} className="cn-button cn-button-large">
              Đăng ký tài khoản
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>

      {/* footer */}
      <footer className="cn-footer">
        <div className="cn-wrap cn-footer-inner">
          <span>© {new Date().getFullYear()} ClassNova</span>

          <span>Hệ thống quản lý học tập trực tuyến</span>

          <a href="#top">Về đầu trang ↑</a>
        </div>
      </footer>
    </div>
  );
}
