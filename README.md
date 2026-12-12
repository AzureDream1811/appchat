# AppChat

AppChat là ứng dụng nhắn tin thời gian thực cho các cuộc trò chuyện riêng và phòng nhóm. Đây chỉ là phần giao diện (frontend), kết nối đến máy chủ REST/WebSocket bên ngoài và dùng Cloudinary để lưu ảnh đại diện, tệp đính kèm.

> Mã nguồn này không bao gồm máy chủ backend hay cơ sở dữ liệu. Ứng dụng cần kết nối đến một backend tương thích. Xem phần [Yêu cầu backend](#backend-requirements).

> AppChat được xây dựng độc lập. LongChat chỉ là nguồn tham khảo về ý tưởng tính năng.

## Tính năng

### Tài khoản

- Đăng ký, đăng nhập và đăng xuất
- Các trang chat yêu cầu đăng nhập
- Xem thông tin tóm tắt tài khoản

### Trò chuyện và phòng nhóm

- Nhắn tin trực tiếp và trò chuyện nhóm
- Tạo nhóm hoặc tham gia bằng tên nhóm
- Tham gia nhóm qua liên kết mời
- Xem danh sách thành viên
- Xem trước tin nhắn trong danh sách hội thoại
- Danh sách hội thoại phù hợp với màn hình nhỏ

### Tin nhắn

- Nhắn tin văn bản theo thời gian thực
- Hiển thị thời gian gửi
- Định dạng nội dung theo kiểu Markdown
- Chèn emoji
- Gửi ảnh, video và các loại tệp khác
- Xem trước ảnh/video và tải tệp xuống

### Trải nghiệm sử dụng

- Giao diện dùng được trên máy tính, máy tính bảng và điện thoại
- Thông báo kết quả thao tác
- Hiển thị trạng thái tải và màn hình trống
- Tự kết nối lại khi mạng bị gián đoạn tạm thời
- Có trang báo lỗi và trạng thái dự phòng
- Hỗ trợ thao tác bằng bàn phím

## Hướng dẫn sử dụng AppChat

Dưới đây là các chức năng hiện có và cách sử dụng.

### Các chức năng

| Chức năng | Mô tả |
| --- | --- |
| Tài khoản | Đăng ký, đăng nhập và đăng xuất. |
| Trò chuyện | Nhắn tin trực tiếp hoặc trong nhóm; xem thời gian gửi và tải tin nhắn cũ. |
| Soạn tin nhắn | Chèn emoji và định dạng văn bản bằng thanh công cụ. Nhấn Enter để gửi hoặc Shift+Enter để xuống dòng. |
| Danh bạ | Xem bạn bè và nhóm, tìm kiếm, sắp xếp tên và mở cuộc trò chuyện. |
| Nhóm chat | Tạo nhóm, tham gia nhóm bằng tên hoặc liên kết mời, xem thành viên và rời nhóm. |
| Tệp đính kèm | Gửi nhiều ảnh, video hoặc loại tệp khác trong giới hạn dung lượng; xem ảnh/video và tải tệp xuống. |
| Thông báo | Báo kết quả các thao tác như đăng nhập, gửi tệp và tạo/tham gia nhóm. |
| Hồ sơ | Xem tên người dùng và số lượng cuộc trò chuyện/nhóm; đăng xuất từ cửa sổ hồ sơ. |

Đăng nhập và trò chuyện cần máy chủ bên ngoài; tệp được tải thẳng lên Cloudinary. Nếu các dịch vụ này chưa được cấu hình hoặc không hoạt động, những chức năng liên quan sẽ không dùng được.

#### Chức năng chưa hoàn chỉnh

- Mục **Công việc** hiện chỉ thông báo rằng tính năng đang được phát triển.
- Các nút gọi thoại và gọi video hiện chỉ hiển thị trên giao diện, chưa thực hiện cuộc gọi.
- Trong cửa sổ hồ sơ hiện chưa có chức năng chỉnh sửa thông tin.

### Quy trình sử dụng chi tiết

#### Tạo tài khoản và đăng nhập

1. Mở trang **Đăng ký**, nhập tên người dùng, mật khẩu và xác nhận mật khẩu.
2. Tên người dùng chỉ được chứa chữ cái Latin, chữ số và dấu gạch dưới. Mật khẩu cần ít nhất 6 ký tự; hai ô mật khẩu phải giống nhau.
3. Ứng dụng gửi thông tin đến máy chủ. Khi đăng ký thành công, một thông báo xuất hiện và ứng dụng chuyển về trang đăng nhập.
4. Đăng nhập bằng tên người dùng và mật khẩu. Khi đăng nhập thành công, ứng dụng mở trang chat. Nếu trước đó bạn được chuyển đến trang cần đăng nhập, ứng dụng sẽ quay lại trang đó.
5. Để đăng xuất, mở hồ sơ hoặc chọn nút đăng xuất, sau đó xác nhận.

#### Mở cuộc trò chuyện

1. Chọn một người hoặc nhóm trong danh sách ở cột bên trái để mở hội thoại.
2. Dùng ô tìm kiếm để lọc hội thoại theo tên. Chọn tab **Chưa đọc** để chỉ xem các hội thoại có tin chưa đọc.
3. Trong mục **Danh bạ**, chuyển giữa danh sách bạn bè và nhóm. Bạn có thể tìm kiếm, sắp xếp tên A–Z/Z–A hoặc nhập tên người dùng để tìm người và bắt đầu trò chuyện.
4. Cuộn lên đầu hội thoại để tải các tin nhắn cũ hơn. Nếu tải không thành công, ứng dụng sẽ báo lỗi.

#### Gửi tin nhắn

1. Mở hội thoại và nhập nội dung vào ô soạn tin.
2. Nhấn **Enter** để gửi. Nhấn **Shift+Enter** để xuống dòng.
3. Chọn nút emoji để chèn biểu tượng. Thanh định dạng có các tùy chọn tiêu đề, in đậm, in nghiêng, gạch chân, mã, trích dẫn, danh sách và liên kết.
4. Tin nhắn xuất hiện trong hội thoại ngay khi gửi. Nếu gửi thất bại, ứng dụng sẽ báo lỗi.

#### Tạo hoặc tham gia nhóm

1. Chọn nút nhóm ở thanh bên hoặc trong mục **Danh bạ**.
2. Để tạo nhóm, chọn **Tạo nhóm mới**, nhập tên rồi gửi. Khi tạo thành công, nhóm sẽ được mở.
3. Để tham gia nhóm có sẵn, chọn **Tham gia nhóm đã có**, nhập đúng tên nhóm rồi xác nhận.
4. Bạn cũng có thể mở liên kết mời dạng `/join-room/<tên-nhóm>` và làm theo thông báo trên trang.
5. Trong hội thoại nhóm, mở **Thông tin hội thoại** để xem thành viên và sao chép liên kết mời. Chủ nhóm không thể rời nhóm; thành viên khác có thể chọn **Rời phòng** rồi xác nhận.

#### Gửi ảnh, video và tệp

1. Trong hội thoại, chọn nút hình ảnh để chọn ảnh hoặc nút kẹp giấy để chọn tệp. Có thể chọn nhiều tệp cùng lúc.
2. Tệp được tải lên Cloudinary. Tiến độ hiển thị trong khu vực soạn tin; sau đó liên kết tệp được gửi vào hội thoại.
3. Mỗi ảnh tối đa 10 MB. Video và các loại tệp khác tối đa 100 MB.
4. Ảnh hiển thị trong tin nhắn; chọn ảnh để phóng to. Video có thể phát hoặc mở riêng. Các tệp khác hiện tên và nút tải xuống.
5. Nếu tải lên hoặc gửi tin nhắn lỗi, ứng dụng sẽ báo. Mở **Thông tin hội thoại** để xem lại ảnh, video và tệp đã gửi.

#### Tải tệp đã nhận

1. Chọn tên tệp trong tin nhắn hoặc trong danh sách tệp ở phần thông tin hội thoại.
2. Ứng dụng tải tệp từ Cloudinary xuống thiết bị. Nếu Cloudinary từ chối yêu cầu, thông báo sẽ hiển thị lỗi trả về.
3. Lỗi `Customer is marked as untrusted` hoặc `show_original_customer_untrusted` là lỗi phân phối tệp từ Cloudinary, không phải lỗi gửi tin nhắn. Quản trị viên Cloudinary cần kiểm tra cài đặt phân phối PDF/ZIP hoặc liên hệ bộ phận hỗ trợ của Cloudinary.

#### Thông báo

- Thông báo kết quả xuất hiện ở góc trên bên phải.
- Tiến độ tải tệp hiển thị trong khu vực soạn tin.
- Lỗi nhập liệu hiển thị ngay dưới biểu mẫu để bạn sửa.

#### Hồ sơ và đăng xuất

1. Chọn biểu tượng tài khoản để mở hồ sơ.
2. Hồ sơ hiển thị tên người dùng, số cuộc trò chuyện trực tiếp và số nhóm đã tham gia.
3. Chọn **Đăng xuất** rồi xác nhận để kết thúc phiên.

## Công nghệ sử dụng

- React 19 và TypeScript
- Vite 7
- React Router 7 (`react-router-dom`)
- Redux Toolkit và React Redux để quản lý trạng thái
- Tailwind CSS 4 (`@tailwindcss/vite`, `tw-animate-css`)
- Radix UI (Popover, Slot), `class-variance-authority`, `clsx` và `tailwind-merge`
- Axios để gửi yêu cầu REST
- Lucide React cho biểu tượng
- Framer Motion cho hiệu ứng
- `emoji-picker-react` để chọn emoji
- `simple-customize-markdown-converter` để định dạng tin nhắn
- `locale-time-diff` để hiển thị thời gian tương đối
- WebSocket cho tin nhắn thời gian thực
- Cloudinary để tải ảnh đại diện và tệp đính kèm
- ESLint để kiểm tra mã nguồn

## Cấu trúc ứng dụng

### Các lớp chính

```text
Giao diện
    │
    ▼
React Router + trang
    │
    ▼
Trạng thái Redux Toolkit
    │
    ▼
Dịch vụ và middleware
    ├── Yêu cầu API bằng Axios
    └── Giao tiếp WebSocket
    │
    ▼
Dịch vụ backend bên ngoài
```

### Vai trò của phần giao diện

- **React + TypeScript:** xây dựng phần giao diện
- **React Router:** chuyển trang
- **Redux Toolkit:** quản lý trạng thái dùng chung
- **Axios:** gửi yêu cầu HTTP/API
- **WebSocket:** nhận và gửi tin nhắn thời gian thực
- **Cloudinary:** lưu ảnh và tệp đính kèm
- **Tailwind CSS / CSS:** trình bày giao diện
- **GitHub Actions + GitHub Pages:** triển khai ứng dụng giao diện

### Luồng hoạt động

Gửi tin nhắn:

```text
Thành phần chat
  → Redux thunk (hiển thị tin nhắn trước khi máy chủ xác nhận)
  → Dịch vụ chat
  → Máy chủ WebSocket
  → Middleware xử lý tin nhắn nhận được
  → Trạng thái Redux
  → Giao diện hiển thị tin nhắn
```

Tải danh sách hội thoại và lịch sử tin nhắn:

```text
Thành phần React
  → Redux thunk
  → Dịch vụ WebSocket
  → Máy chủ WebSocket
  → Trạng thái Redux
  → Giao diện hiển thị dữ liệu
```

Tải tệp đính kèm:

```text
Chọn tệp
  → Hook useUpload
  → Preset tải lên không cần chữ ký của Cloudinary
  → Cloudinary trả URL cho ứng dụng
```

### Phạm vi mã nguồn

Mã nguồn này chỉ chứa **frontend**, không có:

- Mã nguồn API backend
- Máy chủ WebSocket
- Cơ sở dữ liệu
- Máy chủ xác thực
- Cấu hình triển khai máy chủ

Để ứng dụng hoạt động đầy đủ, cần có các dịch vụ bên ngoài:

```text
Ứng dụng giao diện + máy chủ API + máy chủ WebSocket + dịch vụ lưu trữ
```

<a id="backend-requirements"></a>
## Yêu cầu backend

Ứng dụng cần backend bên ngoài để xử lý đăng nhập, hội thoại, tin nhắn và kết nối WebSocket.

### Mô hình dữ liệu tham khảo

Kho mã nguồn này không có cấu trúc dữ liệu của backend. Mô hình dưới đây chỉ để tham khảo, không phải đặc tả bắt buộc.

```text
User
 ├── có nhiều tin nhắn trực tiếp
 ├── tham gia nhiều phòng
 └── gửi nhiều tin nhắn trong phòng

Room
 ├── có nhiều thành viên
 └── có nhiều tin nhắn

Message
 ├── thuộc về người gửi
 ├── thuộc về hội thoại trực tiếp hoặc phòng
 └── có thể chứa tệp đính kèm
```

**Người dùng**

```text
User
- id
- username
- password hoặc thông tin xác thực
- description
- avatarUrl
- status
- createdAt
- updatedAt
```

Giao diện lưu tên người dùng hiện tại trên thiết bị và dùng các trường như `username`.

**Hội thoại trực tiếp**

```text
DirectConversation
- id
- userOneId
- userTwoId
- createdAt
```

Hội thoại trực tiếp chứa tin nhắn giữa hai người dùng.

**Phòng chat**

```text
Room
- id
- name
- inviteCode
- ownerId
- createdAt
```

Người dùng có thể tạo phòng, tham gia bằng tên hoặc mở liên kết mời.

**Thành viên phòng**

```text
RoomMember
- roomId
- userId
- role
- joinedAt
```

Đây là quan hệ nhiều-nhiều giữa người dùng và phòng chat.

**Tin nhắn**

```text
Message
- id
- senderId
- roomId          có thể rỗng
- receiverId      có thể rỗng
- content
- messageType     // people, room, image, sticker
- createdAt
- updatedAt
- deletedAt
```

Tin nhắn có thể là:

```text
Tin nhắn trực tiếp:
senderId + receiverId

Tin nhắn trong phòng:
senderId + roomId
```

Phần giao diện gửi dữ liệu theo dạng:

```json
{
  "name": "senderUsername",
  "to": "tên phòng hoặc tên người nhận",
  "mes": "nội dung tin nhắn",
  "type": "people or room"
}
```

**Tệp đính kèm**

```text
Attachment
- id
- messageId
- url
- fileName
- fileType
- fileSize
- createdAt
```

Tệp được lưu ở dịch vụ bên ngoài như Cloudinary. Backend lưu URL và thông tin của tệp.

**Nhãn dán**

```text
Sticker
- id
- name
- imageUrl
- category
```

Nếu backend có hỗ trợ nhãn dán, tin nhắn có thể lưu ID nhãn dán hoặc URL ảnh trong nội dung.

**Quan hệ giữa các bảng**

```text
User 1 ──── * Message
User * ──── * Room
Room 1 ──── * Message
Message 1 ──── * Attachment
User 1 ──── * DirectConversation
```

Ví dụ về cách bố trí các bảng:

```text
users
  │
  ├── messages.sender_id
  ├── room_members.user_id
  └── direct_conversations.user_one_id/user_two_id

rooms
  │
  ├── room_members.room_id
  └── messages.room_id

messages
  │
  └── attachments.message_id
```

### Sự kiện thời gian thực

Các tên sự kiện dưới đây chỉ là ví dụ cho một hệ thống chat. Backend cần có giao thức tương thích với phần giao diện:

```text
message:send
message:new
message:update
message:delete
message:react
conversation:join
conversation:leave
user:typing
user:presence
message:read
```

Backend phải xác thực người dùng và kiểm tra quyền với từng yêu cầu REST cũng như sự kiện WebSocket. Không dùng riêng dữ liệu từ phần giao diện để quyết định quyền truy cập.

## Cấu trúc thư mục

```text
src/
├── api/
├── components/
│   ├── auth/
│   ├── chat/
│   ├── rooms/
│   ├── profile/
│   └── ui/
├── hooks/
├── pages/
├── routes/
├── services/
├── state/
├── types/
└── utils/
```

## Biến môi trường

Tạo tệp `.env` ở thư mục gốc của dự án:

```env
VITE_API_URL=http://localhost:4000
VITE_WEBSOCKET_URL=ws://localhost:4000
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=appchat_unsigned
```

Chỉ đặt các giá trị công khai trong tệp này. Không đưa API secret hoặc Cloudinary API secret vào biến môi trường của phần giao diện.

### Tải tệp lên Cloudinary

1. Trong Cloudinary Console, mở **Settings → Upload → Upload presets** và tạo preset.
2. Chọn chế độ **Unsigned** và đặt giới hạn tải lên là 100 MB. Ứng dụng giới hạn ảnh ở 10 MB; video và các tệp khác ở 100 MB. Muốn nhận nhiều loại tệp, không giới hạn mục **Allowed formats**; nếu có giới hạn, hãy thêm những định dạng cần dùng.
3. Đặt `VITE_CLOUDINARY_CLOUD_NAME` bằng cloud name và `VITE_CLOUDINARY_UPLOAD_PRESET` bằng tên preset trong `.env`.
4. Khởi động lại bằng `npm run dev`. Ứng dụng tải tệp trực tiếp lên Cloudinary và dùng URL `secure_url` được trả về.

Cloud name và tên preset không cần chữ ký là thông tin công khai. Không đưa Cloudinary API secret hoặc signing key vào `.env` hay mã chạy trên trình duyệt. Người biết tên preset có thể dùng nó để tải tệp lên, vì vậy hãy đặt giới hạn dung lượng, thư mục và mức sử dụng phù hợp.

## Chạy trên máy cá nhân

```bash
npm install
npm run dev
```

Đảm bảo backend đang chạy và có thể truy cập tại các địa chỉ đã cấu hình ở trên.

### Các lệnh thường dùng

| Lệnh | Tác dụng |
| --- | --- |
| `npm run dev` | Chạy máy chủ phát triển Vite |
| `npm run build` | Kiểm tra kiểu bằng `tsc -b`, tạo bản dựng bằng Vite và sao chép `dist/index.html` thành `dist/404.html` để hỗ trợ SPA trên dịch vụ lưu trữ tĩnh |
| `npm run lint` | Kiểm tra mã nguồn bằng ESLint |
| `npm run preview` | Xem thử bản build trên máy |

Trước khi tạo pull request, chạy:

```bash
npm run lint
npm run build
```