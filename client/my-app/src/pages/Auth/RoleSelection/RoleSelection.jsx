import { GraduationCap, Users, ArrowLeft, ChevronRight } from "lucide-react";

import "./RoleSelection.scss";

const roles = [
  {
    value: "Teacher",
    title: "Giáo viên",
    description:
      "Tạo lớp học, giao bài tập, quản lý học sinh và theo dõi kết quả học tập.",
    icon: GraduationCap,
  },
  {
    value: "Student",
    title: "Học sinh",
    description:
      "Tham gia lớp học, tiếp nhận tài liệu, hoàn thành bài tập và xem kết quả.",
    icon: Users,
  },
];

export default function RoleSelection({ onSelectRole, onBack }) {
  return (
    <div className="role-selection-wrapper">
      <button type="button" className="auth-back-link" onClick={onBack}>
        <ArrowLeft size={15} strokeWidth={1.7} />
        Quay lại đăng nhập
      </button>

      <div className="auth-form-heading">
        <span className="auth-form-caption">ĐĂNG KÝ TÀI KHOẢN</span>

        <h2>Lựa chọn vai trò</h2>

        <p>Chọn loại tài khoản phù hợp với mục đích sử dụng của bạn.</p>
      </div>

      <div className="role-options-list">
        {roles.map(({ value, title, description, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className="role-option"
            onClick={() => onSelectRole(value)}
          >
            <div className="role-icon">
              <Icon size={25} strokeWidth={1.5} />
            </div>

            <div className="role-text">
              <h3>{title}</h3>
              <p>{description}</p>
            </div>

            <ChevronRight size={18} strokeWidth={1.5} className="role-arrow" />
          </button>
        ))}
      </div>

      <div className="role-note">
        <strong>Lưu ý</strong>

        <p>
          Mỗi loại tài khoản có quyền truy cập và chức năng khác nhau trong hệ
          thống EduClass.
        </p>
      </div>

      <div className="auth-footer">
        <span>Đã có tài khoản?</span>

        <button type="button" onClick={onBack}>
          Đăng nhập
        </button>
      </div>
    </div>
  );
}
