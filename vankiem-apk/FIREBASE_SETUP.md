# Bật tài khoản & lưu online cho Vân Kiếm Lục (Firebase)

Làm một lần, khoảng 10 phút, bằng tài khoản Google của bạn. Gói miễn phí (Spark) là đủ.

1. Vào https://console.firebase.google.com → **Create a project** (Tạo dự án), đặt tên ví dụ `vankiemluc`. Không cần bật Google Analytics.
2. **Build → Authentication → Get started → Sign-in method**, bật:
   - **Anonymous** (Ẩn danh): người chơi mới tự có tài khoản khách, lưu online ngay.
   - **Email/Password**: để gắn email và đăng nhập lại khi đổi máy.
3. **Build → Firestore Database → Create database** → chọn vị trí gần Việt Nam (ví dụ `asia-southeast1`) → **Start in production mode**.
   Sau đó mở tab **Rules**, xóa hết, dán toàn bộ nội dung tệp `firestore.rules` (cùng thư mục với tệp này) → **Publish**.
4. **Project settings (bánh răng) → General → Your apps → biểu tượng `</>` (Web)** → đặt tên app → **Register app**.
   Firebase hiện một đoạn `const firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ..., ... }`.
   **Gửi đoạn đó cho Claude** (các giá trị này không phải mật khẩu, được phép nằm trong app).

Tùy chọn, để có nút **Đăng nhập Google** trong APK:

5. Cũng trong **Your apps → Add app → Android**: package name `com.vankiem.game`,
   SHA-1: `CE:FF:76:9F:1A:28:12:98:4E:F8:FA:EB:0C:4C:5D:8A:DC:40:43:28` → Register → tải tệp **google-services.json** và gửi cho Claude.
   Rồi vào **Authentication → Sign-in method** bật thêm **Google**.
