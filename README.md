# Tri Ân

Một trang web dùng chung một album. Người quản trị cập nhật ảnh trong Google Drive. Khách mở hộp quà, xem lời chúc và lần lượt chạm để xem ảnh. Chạm thêm sau ảnh cuối để nghe tiếng vỗ tay và xem toàn bộ album.

## Xem thử

Dùng Node.js 20 trở lên, chạy `npm run dev` và mở địa chỉ được in trong terminal (mặc định http://127.0.0.1:4173). Chạy `npm test` để kiểm tra API với dữ liệu mô phỏng. Không cần cài thư viện. Khi chưa đặt cả hai biến môi trường, API trả về ba hình minh họa mẫu.

## Thiết lập một lần

1. Dùng tài khoản quản trị tạo một thư mục Google Drive riêng cho các ảnh muốn công bố. Sao chép ID sau phần `/folders/` trong URL, bỏ phần từ dấu hỏi trở đi.
2. Trong [Google Cloud Console](https://console.cloud.google.com/apis/library/drive.googleapis.com), chọn hoặc tạo dự án và bật Google Drive API.
3. Mở [Service Accounts](https://console.cloud.google.com/iam-admin/serviceaccounts), tạo tài khoản dịch vụ riêng. Không cần cấp vai trò IAM cho dự án. Sao chép địa chỉ email của tài khoản dịch vụ rồi chia sẻ riêng thư mục ảnh cho email này với quyền **Người xem**. Giữ quyền truy cập chung của thư mục ở chế độ **Bị hạn chế**.
4. Trong tài khoản dịch vụ, mở **Keys → Add key → Create new key → JSON**. Cất tệp ngoài thư mục dự án. Không gửi khóa qua chat hoặc đưa vào Git. [Hướng dẫn của Google](https://developers.google.com/workspace/guides/create-credentials#service-account).
5. Trên Vercel, import repository với thư mục gốc là thư mục chứa index.html. Chọn framework **Other**, để trống Build Command và dùng thư mục gốc làm Output Directory. Thư mục api chứa Vercel Function chạy Node.js. Không cần build giao diện.
6. Trong Environment Variables, đặt `DRIVE_FOLDER_ID` bằng ID ở bước 1 và `GOOGLE_SERVICE_ACCOUNT_JSON` bằng toàn bộ nội dung JSON ở bước 4, gồm cả hai dấu ngoặc nhọn. Giữ nguyên các ký tự `\n` bên trong private_key. Đặt khóa ở chế độ Sensitive cho Production. Chỉ cấp cho Preview nếu muốn bản xem trước dùng album thật. Deploy sau khi đặt biến. Nếu thay biến sau này, cần deploy lại để áp dụng.
7. Mở trang, thử xem hết album. Có thể kiểm tra đường dẫn `/api/photos` để xem danh sách ảnh. Nếu đường dẫn trả 503, kiểm tra hai biến. Nếu trả 502, kiểm tra khóa, Drive API và quyền đọc. Nếu danh sách rỗng, kiểm tra ID, quyền chia sẻ và định dạng ảnh.

## Thay ảnh sau khi triển khai

- Thêm, xóa và đổi tên tệp trực tiếp trong thư mục. Xếp thứ tự theo tên tự nhiên, ví dụ 01.jpg, 02.jpg, 10.jpg. Chỉ đọc ảnh ở cấp đầu tiên. Hỗ trợ JPEG, PNG, WebP, GIF và AVIF. Chuyển HEIC sang JPEG trước khi tải lên. Nên tối ưu ảnh cho điện thoại.
- Đợi khoảng 30 giây rồi tải lại trang để lấy danh sách mới. Phiên trình chiếu đang mở giữ nguyên thứ tự đến khi mở lại. Không cần build hoặc deploy lại khi thay ảnh.
- **Bất kỳ ai truy cập được website đều có thể xem và lưu ảnh qua API của trang.** Quyền riêng tư của thư mục Drive chỉ giới hạn truy cập trực tiếp vào Drive. Chỉ dùng ảnh được phép chia sẻ. Các ảnh đã tải có thể còn trong bộ nhớ đệm trình duyệt.
- Tiếng vỗ tay phát khi người xem chạm sau ảnh cuối, phụ thuộc thiết lập âm thanh của thiết bị.

