# OKX Tax VN

[Trang tính trên GitHub Pages](https://timtini.github.io/okx-tax-vn/) · Chọn **Tải bản kết nối OKX** để nhận file HTML đã kiểm tra SHA-256.

Ứng dụng độc lập cho cá nhân cư trú tại Việt Nam. Không liên kết với OKX. Chỉ ước tính kịch bản mọi lần đổi tài sản Spot từ 01/07/2026 theo giờ Việt Nam đều là chuyển nhượng chịu thuế. Kết quả không xác định nghĩa vụ kê khai.

## Sử dụng

- Trên web, xem dữ liệu mẫu hoặc nhập CSV đã chuẩn hóa. GitHub phục vụ file tĩnh và có thể ghi nhận thông tin truy cập. Ứng dụng không tải lịch sử lên GitHub.
- Để đồng bộ, tải okx-local.html và mở file đã tải bằng Chrome. Kiểm tra nguồn file trước khi mở. Chỉ dùng API riêng có quyền Read, tắt Trade và Withdraw. Không nhập khóa vào issue, chat hoặc trang web. Tránh máy dùng chung, tiện ích lạ và lưu mật khẩu tự động.
- Chọn 30 hoặc 89 ngày. Trình duyệt ký HMAC-SHA256 trên máy. API Key, passphrase, chữ ký và thời gian được gửi trực tiếp đến www.okx.com qua HTTPS. Secret Key dùng để ký trên máy. Không có proxy. Nếu khu vực tài khoản yêu cầu domain khác, trình duyệt chặn CORS hoặc đồng hồ máy sai, dùng CSV. Không tắt bảo mật trình duyệt.
- Trong **Tỷ giá VND**, nhập tay hoặc bấm **Lấy tỷ giá tự động**. Ứng dụng cập nhật ô trống, giá mẫu và giá tự động, đồng thời giữ giá bạn đã sửa. Muốn dùng lại giá tự động, xóa giá trong ô rồi bấm nút. Nếu thiếu giá hoặc mất mạng, vẫn có thể nhập tay.
- Nút này gửi yêu cầu HTTPS trực tiếp đến [CoinGecko](https://docs.coingecko.com/reference/simple-price) cho một danh sách cố định gồm USDT, BTC, ETH, USDC, DAI, OKB, SOL, FDUSD, PYUSD, USDG, XRP, DOGE, BNB, TRX và USDE. Dịch vụ thấy IP kết nối. Ứng dụng không gửi khóa OKX, lịch sử hay danh mục cá nhân trong yêu cầu này.
- Mỗi đồng dùng chung một tỷ giá cho mọi giao dịch. Giá tự động là giá tham khảo gần nhất. Khi kê khai, cần đối chiếu giá tại thời điểm phát sinh thu nhập.
- Dữ liệu trong phiên mất khi tải lại. File xuất chứa lịch sử tài chính, cần tự bảo vệ.

## CSV đầu vào

Dùng dấu phẩy, số thập phân dùng dấu chấm, thời gian Unix mili giây, id duy nhất cho mỗi lần khớp. Đây là định dạng của ứng dụng, cần chuyển cột từ sao kê nếu khác.

~~~csv
id,time,pair,side,qty,price
101,1796086800000,BTC-USDT,sell,0.01,80000
102,1796086900000,ETH-USDT,buy,0.1,2000
~~~

Ví dụ chọn Tất cả và nhập 26000 VND/USDT. Hai giao dịch lần lượt chuyển đi 0,01 BTC và 200 USDT. Tổng giá trị 26.000.000 đồng, ước tính 26.000 đồng.

## Phạm vi

Giá trị mỗi lần khớp = số lượng đồng cơ sở × giá khớp × tỷ giá VND của đồng định giá. Thuế giả định = giá trị × 0,1%. Không trừ giá vốn, lỗ hoặc phí. Một lần khớp chỉ tính một chiều chuyển đi. Không cộng lại dòng biến động số dư. Không bao gồm P2P, Convert, phái sinh, Earn, funding, chuyển ví, thuế đã khấu trừ hoặc lịch sử ngoài dữ liệu nhập. Không tự kê khai.

- [Nghị định 253/2026/NĐ-CP, Điều 16, 17 và 62](https://vanban.chinhphu.vn/?classid=1&docid=218684&orggroupid=2&pageid=27160)
- [Thông tư 89/2026/TT-BTC, Điều 22 khoản 8](https://vanban.chinhphu.vn/default.aspx?docid=218974&pageid=27160)
- [OKX API v5](https://www.okx.com/docs-v5/en/) và [hướng dẫn tải sao kê](https://www.okx.com/help/how-do-i-download-my-statements)
- [Khuyến cáo bảo mật của GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## Kiểm tra và đóng gói

Dùng Node.js 22+ tại thư mục dự án. Không cần cài thư viện.

~~~sh
node --test okx.test.mjs
node build.mjs
~~~

Mở okx-local.html để kiểm tra. Chỉ tải bản từ nguồn tin cậy hoặc tự tạo từ mã đã kiểm tra.
