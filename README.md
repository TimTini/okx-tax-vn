# OKX Tax VN

[Trang tính trên GitHub Pages](https://timtini.github.io/okx-tax-vn/) · Chọn **Tải bản kết nối OKX** để nhận file HTML đã kiểm tra SHA-256.

Ứng dụng độc lập cho cá nhân cư trú tại Việt Nam. Không liên kết với OKX. Ước tính thuế trên giao dịch bán Spot và P2P bằng VND từ 01/07/2026 theo giờ Việt Nam. Lệnh mua vẫn hiện trong lịch sử và luồng tài sản nhưng không tính thuế. Kết quả không xác định nghĩa vụ kê khai.

## Sử dụng

- Trên web, xem dữ liệu mẫu hoặc nhập CSV đã chuẩn hóa. GitHub phục vụ file tĩnh và có thể ghi nhận thông tin truy cập. Ứng dụng không tải lịch sử lên GitHub.
- Để đồng bộ, tải okx-local.html và mở file đã tải bằng Chrome. Kiểm tra nguồn file trước khi mở. Chỉ dùng API riêng có quyền Read, tắt Trade và Withdraw. Không nhập khóa vào issue, chat hoặc trang web. Tránh máy dùng chung, tiện ích lạ và lưu mật khẩu tự động.
- Chọn 30 hoặc 89 ngày. Trình duyệt ký HMAC-SHA256 trên máy. API Key, passphrase, chữ ký và thời gian được gửi trực tiếp đến www.okx.com qua HTTPS. Secret Key dùng để ký trên máy. Không có proxy. Nếu khu vực tài khoản yêu cầu domain khác, trình duyệt chặn CORS hoặc đồng hồ máy sai, dùng CSV. Không tắt bảo mật trình duyệt.
- Trong **Tỷ giá VND**, nhập tay hoặc bấm **Lấy tỷ giá tự động**. Ứng dụng cập nhật ô trống, giá mẫu và giá tự động, đồng thời giữ giá bạn đã sửa. Muốn dùng lại giá tự động, xóa giá trong ô rồi bấm nút. Nếu thiếu giá hoặc mất mạng, vẫn có thể nhập tay.
- Nút này gửi yêu cầu HTTPS trực tiếp đến [CoinGecko](https://docs.coingecko.com/reference/simple-price) cho một danh sách cố định gồm USDT, BTC, ETH, USDC, DAI, OKB, SOL, FDUSD, PYUSD, USDG, XRP, DOGE, BNB, TRX và USDE. Dịch vụ thấy IP kết nối. Ứng dụng không gửi khóa OKX, lịch sử hay danh mục cá nhân trong yêu cầu này.
- Mỗi đồng dùng chung một tỷ giá cho mọi giao dịch. Giá tự động là giá tham khảo gần nhất. Khi kê khai, cần đối chiếu giá tại thời điểm phát sinh thu nhập.
- Dữ liệu trong phiên mất khi tải lại. File xuất chứa lịch sử tài chính, cần tự bảo vệ.

## CSV Spot

Dùng dấu phẩy, số thập phân dùng dấu chấm, thời gian khớp lệnh Unix mili giây (API dùng fillTime), id duy nhất cho mỗi lần khớp. Không dùng dấu phân cách hàng nghìn hay dấu phẩy trong ô. Đây là định dạng của ứng dụng, cần chuyển cột từ sao kê nếu khác.

~~~csv
id,time,pair,side,qty,price
101,1796086800000,BTC-USDT,sell,0.01,80000
102,1796086900000,ETH-USDT,buy,0.1,2000
~~~

Ví dụ chọn Tất cả và nhập 26000 VND/USDT. Lệnh bán 0,01 BTC ở giá 80.000 USDT/BTC có giá trị 20.800.000 đồng, thuế ước tính 20.800 đồng. Lệnh mua ETH vẫn hiện trong lịch sử và luồng tài sản, nhưng không cộng thuế.

## Bán P2P bằng VND

Chọn **Spot**, **P2P** hoặc **cả hai** để so sánh. Mặc định hiển thị Spot. Ứng dụng không quyết định bạn được chọn nghĩa vụ nào khi kê khai.

API hiện tại chỉ đọc Spot. Từ [lịch sử lệnh P2P OKX](https://www.okx.com/vi/p2p/orders-new), chỉ lấy đơn bán đã hoàn tất bằng VND. Nhập thủ công hoặc chuẩn hóa thành CSV sau. Dùng ngày hoàn tất theo giờ Việt Nam, mã đơn duy nhất và tổng giá trị VND trước phí, không dùng dấu phân cách hàng nghìn. Không nhập lệnh mua, lệnh hủy hay khoản ngân hàng báo có lần thứ hai.

~~~csv
id,date,vnd
P001,2026-12-02,21000000
~~~

Ví dụ trên cho thuế P2P ước tính 21.000 đồng. Kết hợp với ví dụ Spot 20.800 đồng cho 41.800 đồng nếu cả hai lần bán đều chịu thuế. Giữ USDT không làm phát sinh thêm một lần bán. Chưa có kết luận riêng cho chuỗi BTC → USDT → VND trên OKX trong các nguồn đã đối chiếu.

## Phạm vi

Giá trị lệnh bán Spot = số lượng đồng cơ sở × giá khớp × tỷ giá VND của đồng định giá. Thuế ước tính = giá trị × 0,1%. Giải đáp câu 1 của Thuế tỉnh An Giang về Binance Spot nêu giao dịch đổi token sang USDT chịu thuế nếu là chuyển nhượng tài sản số đủ điều kiện, tính ở chiều bán chứ không phải cả hai chiều. Vì vậy, ứng dụng không chờ tiền về ngân hàng. Ứng dụng dùng cách hiểu tương tự để ước tính lệnh bán Spot OKX, đây không phải kết luận hay hướng dẫn riêng cho OKX. Việc chỉ giữ USDT không làm phát sinh thêm lệnh bán trong phép tính này. Không trừ giá vốn, lỗ hoặc phí. Không cộng lại dòng biến động số dư. Không bao gồm Convert, phái sinh, Earn, funding, chuyển ví, thuế đã khấu trừ hoặc lịch sử ngoài dữ liệu nhập. Ứng dụng bỏ qua giao dịch trước 01/07/2026 để ước tính, không kết luận rằng các giao dịch đó được miễn thuế. Không tự kê khai.

- [Thuế cơ sở 18 Hà Nội](https://tpcp.mof.gov.vn/hoidapcstc/home/cthoidap/166757) cho biết chưa có cơ sở hướng dẫn trường hợp Binance được hỏi. Các trả lời chưa thống nhất. Không dùng số ước tính làm kết luận kê khai cho OKX.
- [Giải đáp của Thuế tỉnh An Giang, câu 1](https://portal.mof.gov.vn/hoidapcstc/home/cthoidap/166266)

- [Thuế tỉnh Cà Mau](https://ttcg.mof.gov.vn/hoidapcstc/home/cthoidap/166114) nêu mốc 27/03/2026. Xem riêng các giao dịch trước mốc 01/07/2026 của ứng dụng.
- [Luật Thuế thu nhập cá nhân, Điều 3, 19, 29](https://vanban.chinhphu.vn/?docid=218215&pageid=27160)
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
