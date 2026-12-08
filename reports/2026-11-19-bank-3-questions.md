# Ngân hàng câu hỏi 3 — TTS Fullstack

JD 5 · ngân hàng `LOCKED`, phiên bản 1 · 96 câu · thời gian làm bài 45 phút

| Loại | VALIDATED | REJECTED | Khác |
|---|---|---|---|
| MCQ | 70 | 18 | 0 |
| ESSAY | 7 | 1 | 0 |

Lý do loại (một câu có thể nhiều lý do): `WEAK_DISTRACTORS` ×12, `ANSWER_LEAKED` ×4, `UNCLEAR` ×3, `MULTIPLE_CORRECT` ×1, `RUBRIC_MISMATCH` ×1


## Độ phủ theo ô

| Phần | Kỹ năng | Độ khó | Câu mỗi đề | VALIDATED | REJECTED |
|---|---|---|---|---|---|
| A | Java | MEDIUM | 1 | 4 | 2 |
| A | Spring Boot | HARD | 1 | 3 | 1 |
| A | React | EASY | 1 | 3 | 1 |
| A | Vue.js | HARD | 1 | 3 | 0 |
| A | Next.js | MEDIUM | 1 | 3 | 1 |
| A | Node.js | EASY | 1 | 4 | 2 |
| A | Python | EASY | 1 | 4 | 0 |
| A | Go | MEDIUM | 1 | 3 | 0 |
| A | JavaScript | MEDIUM | 1 | 4 | 0 |
| A | TypeScript | HARD | 1 | 4 | 0 |
| A | REST API | EASY | 1 | 4 | 0 |
| A | relational databases | EASY | 1 | 4 | 1 |
| A | NoSQL databases | EASY | 1 | 4 | 0 |
| A | API security | MEDIUM | 1 | 3 | 1 |
| A | OAuth | EASY | 1 | 3 | 1 |
| A | JWT | MEDIUM | 1 | 3 | 3 |
| A | containerized deployments | MEDIUM | 1 | 3 | 1 |
| A | cloud architectures | MEDIUM | 1 | 4 | 2 |
| A | Microservices | MEDIUM | 1 | 3 | 1 |
| A | secure system integration | EASY | 1 | 4 | 1 |
| B | Java | MEDIUM | 1 | 4 | 0 |
| B | JavaScript | MEDIUM | 1 | 3 | 1 |

---

## Phần A — Trắc nghiệm


### A · Java · MEDIUM


#### #1 ❌ REJECTED — WEAK_DISTRACTORS

Một lớp `UserKey` có trường `id` và ghi đè `equals()` để hai đối tượng có cùng `id` được coi là bằng nhau, nhưng không ghi đè `hashCode()`. Một `HashMap<UserKey, String>` lưu giá trị bằng một `UserKey`, sau đó tìm bằng một đối tượng `UserKey` khác có cùng `id`. Cách sửa nào phù hợp để phép tìm hoạt động theo `id`?

- **A.** Ghi đè `hashCode()` sao cho các đối tượng có cùng `id` có cùng hash code. **← đáp án**
- **B.** Chỉ triển khai `Comparable<UserKey>` và so sánh theo `id`.
- **C.** Đổi kiểu giá trị của `HashMap` từ `String` sang `Object`.
- **D.** Giữ nguyên lớp và gọi `containsValue()` thay cho `get()`.

**Giải thích:** `HashMap` dùng cả `hashCode()` và `equals()` để tìm key; các key bằng nhau phải có cùng hash code. `Comparable` không thay thế hợp đồng này. Đổi kiểu giá trị không ảnh hưởng đến việc tìm key, còn `containsValue()` tìm giá trị chứ không tìm key.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án C và D không liên quan đến việc tìm khóa theo id nên khó đóng vai trò phương án nhiễu.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #2 ✅ VALIDATED

Trong Java, một khối `try-with-resources` sử dụng một resource. Phần thân `try` ném `IOException` A, rồi phương thức `close()` của resource cũng ném `IOException` B. Exception nào được truyền ra ngoài?

- **A.** B được truyền ra ngoài; A được thêm vào danh sách suppressed của B.
- **B.** A được truyền ra ngoài; B được thêm vào danh sách suppressed của A. **← đáp án**
- **C.** Một `RuntimeException` mới được tạo và chứa cả A lẫn B.
- **D.** Cả A và B đều bị bỏ qua vì resource đã được đóng.

**Giải thích:** Exception từ phần thân, A, được truyền ra; exception khi đóng, B, được gắn vào A dưới dạng suppressed. B không thay thế A, Java không tự tạo `RuntimeException` mới trong trường hợp này, và các exception không bị bỏ qua.

> Validator tự giải ra: B · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #3 ❌ REJECTED — UNCLEAR

Cho `List<Integer> numbers = List.of(1, 2, 3, 4);`. Biểu thức nào tạo một `List<Integer>` chứa bình phương của các số chẵn, theo thứ tự ban đầu?

- **A.** `numbers.stream().map(x -> x * x).filter(x -> x % 2 != 0).toList()`
- **B.** `numbers.stream().filter(x -> x % 2 == 0).map(x -> x * x).toList()` **← đáp án**
- **C.** `numbers.stream().filter(x -> x % 2 == 0).count()`
- **D.** `numbers.stream().map(x -> x % 2 == 0).toList()`

**Giải thích:** Lọc số chẵn rồi bình phương tạo danh sách `[4, 16]` theo thứ tự ban đầu. Phương án đầu lọc bình phương lẻ; `count()` trả về số lượng; phương án cuối tạo danh sách giá trị boolean.

> Validator tự giải ra: B · độ khó ước lượng `MEDIUM` · ghi chú: Cần nêu phiên bản Java: Stream.toList() chỉ có từ Java 16.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #4 ✅ VALIDATED

Nhiều thread cùng đếm số lần xuất hiện của từng mã bằng một `ConcurrentHashMap<String, Integer>` tên `counts`. Mã chưa có trong map được coi là có số đếm bằng 0. Thao tác nào tăng số đếm của `code` một cách atomic?

- **A.** `counts.put(code, counts.getOrDefault(code, 0) + 1);`
- **B.** `counts.merge(code, 1, Integer::sum);` **← đáp án**
- **C.** `counts.putIfAbsent(code, 1);`
- **D.** `counts.replace(code, counts.getOrDefault(code, 0) + 1);`

**Giải thích:** `merge` thực hiện cập nhật atomic cho key, thêm 1 nếu vắng mặt hoặc cộng 1 vào giá trị hiện tại. `getOrDefault` rồi `put` gồm nhiều thao tác nên có thể mất cập nhật. `putIfAbsent` không tăng giá trị đã có; `replace` không thêm key vắng mặt và phép đọc rồi thay thế không atomic như một phép tăng.

> Validator tự giải ra: B · độ khó ước lượng `HARD`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #84 ✅ VALIDATED

Đoạn Java sau in ra gì?
```java
class Animal {
    String sound() { return "animal"; }
}
class Dog extends Animal {
    @Override
    String sound() { return "dog"; }
}
Animal pet = new Dog();
System.out.println(pet.sound());
```

- **A.** `animal`
- **B.** `dog` **← đáp án**
- **C.** `Animal`
- **D.** Đoạn code không biên dịch vì kiểu biến là `Animal`.

**Giải thích:** Phương thức instance được chọn theo kiểu thực tế của đối tượng, nên kết quả là `dog`. `animal` sẽ là kết quả nếu đối tượng thực sự là `Animal`; `Animal` không phải giá trị được trả về. Phép gán một `Dog` cho biến kiểu `Animal` hợp lệ nên code biên dịch.

> Validator tự giải ra: B · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #85 ✅ VALIDATED

Một phương thức duyệt `ArrayList<String> items` và cần xóa mọi phần tử rỗng ngay trong lúc duyệt. Cách nào phù hợp mà không trực tiếp sửa list bên ngoài iterator?

- **A.** Dùng `Iterator` và gọi `iterator.remove()` sau khi `next()` trả về chuỗi rỗng. **← đáp án**
- **B.** Dùng `Iterator` và gọi `items.remove(value)` sau khi `next()` trả về chuỗi rỗng.
- **C.** Dùng vòng lặp `for-each` và gọi `items.remove(value)` khi gặp chuỗi rỗng.
- **D.** Dùng `Iterator` và gọi `iterator.remove()` trước mỗi lần gọi `next()`.

**Giải thích:** `Iterator.remove()` xóa phần tử vừa được `next()` trả về và là cách sửa cấu trúc list an toàn trong khi dùng iterator. Gọi `items.remove(value)` trực tiếp trong hai cách duyệt có thể gây `ConcurrentModificationException`. Gọi `iterator.remove()` trước `next()` gây `IllegalStateException`.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Spring Boot · HARD


#### #5 ❌ REJECTED — WEAK_DISTRACTORS

Một ứng dụng Spring Boot dùng cơ chế transaction dựa trên proxy mặc định. Bean `OrderService` có phương thức public `place()` không có annotation; bên trong, `place()` gọi trực tiếp `this.save()`. Phương thức public `save()` có `@Transactional`. Không có transaction nào tồn tại trước khi gọi `place()`. Điều gì xảy ra với transaction khi `save()` được gọi theo cách này?

- **A.** Một transaction mới được tạo vì `save()` là phương thức public.
- **B.** Không có transaction được tạo bởi annotation trên `save()` vì lời gọi nội bộ bỏ qua proxy. **← đáp án**
- **C.** Một transaction được tạo cho toàn bộ `place()` ngay khi bean được khởi tạo.
- **D.** Ứng dụng không khởi động được vì hai phương thức nằm trong cùng một bean.

**Giải thích:** Lời gọi qua `this` không đi qua proxy nên interceptor không áp dụng `@Transactional` cho `save()`. Public không đủ để tạo transaction; Spring cũng không tự bao `place()` hay từ chối khởi động chỉ vì cấu trúc này.

> Validator tự giải ra: B · độ khó ước lượng `HARD` · ghi chú: Các phương án C và D nêu những hệ quả khó xảy ra chỉ vì hai phương thức nằm trong cùng bean.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #6 ✅ VALIDATED

Một phương thức service public được gọi qua Spring transaction proxy và có `@Transactional` với cấu hình rollback mặc định. Phương thức ghi một bản ghi, sau đó ném một checked exception `ImportException` ra ngoài. Giả sử database và transaction manager hoạt động bình thường, thay đổi nào đảm bảo transaction được rollback khi exception này xảy ra?

- **A.** Thêm `rollbackFor = ImportException.class` vào `@Transactional`. **← đáp án**
- **B.** Thêm `readOnly = true` vào `@Transactional`.
- **C.** Bắt `ImportException` trong phương thức rồi trả về bình thường.
- **D.** Đổi propagation sang `SUPPORTS` mà không thay đổi rollback rule.

**Giải thích:** Mặc định Spring rollback với unchecked exception và `Error`, không phải mọi checked exception; `rollbackFor` bổ sung rule cho `ImportException`. `readOnly` không thiết lập rule rollback; bắt rồi trả về bình thường không yêu cầu rollback; đổi propagation không sửa rule này.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #7 ✅ VALIDATED

Một Spring Boot auto-configuration khai báo bean `Clock` mặc định bằng `@Bean` và `@ConditionalOnMissingBean(Clock.class)`. Ứng dụng cũng khai báo một bean `Clock` trong cấu hình người dùng được đăng ký bình thường. Cả hai cấu hình đều được xử lý, và không có bean `Clock` nào khác. Kết quả nào đúng?

- **A.** Chỉ bean `Clock` của ứng dụng được tạo; bean mặc định không được tạo. **← đáp án**
- **B.** Cả hai bean được tạo và Spring tự chọn bean mặc định khi inject.
- **C.** Chỉ bean mặc định được tạo vì auto-configuration luôn ưu tiên hơn cấu hình người dùng.
- **D.** Ứng dụng bắt buộc lỗi do hai định nghĩa bean cùng kiểu.

**Giải thích:** Auto-configuration được xét sau định nghĩa bean người dùng; điều kiện missing bean không thỏa nên bean mặc định không được tạo. Vì vậy không có hai bean để lựa chọn hoặc gây lỗi, và auto-configuration không ghi đè bean người dùng trong tình huống này.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #8 ✅ VALIDATED

Ứng dụng Spring Boot dùng Spring Security có hai `SecurityFilterChain`. Chain A có `@Order(1)`, `securityMatcher("/api/**")` và yêu cầu authentication cho mọi request mà nó xử lý. Chain B có `@Order(2)`, không giới hạn `securityMatcher` và cho phép mọi request. Một request ẩn danh tới `/api/orders` sẽ được xử lý thế nào?

- **A.** Chain A xử lý request và không cho truy cập ẩn danh. **← đáp án**
- **B.** Chain B xử lý request vì matcher của nó khớp mọi đường dẫn.
- **C.** Cả hai chain cùng xử lý và quyền cho phép của B ghi đè A.
- **D.** Không chain nào xử lý vì `/api/orders` không khớp chính xác `/api/**`.

**Giải thích:** Spring Security chọn chain đầu tiên khớp theo thứ tự; A khớp `/api/orders` và yêu cầu authentication. B cũng có thể khớp nhưng không được áp dụng sau A. Matcher `/api/**` bao gồm đường dẫn được nêu.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · React · EASY


#### #9 ✅ VALIDATED

Một component React lưu mảng `items` trong state. Cách nào thêm `newItem` mà không thay đổi trực tiếp mảng state hiện tại?

- **A.** `setItems(prev => [...prev, newItem])` **← đáp án**
- **B.** `items.push(newItem)`
- **C.** `items[items.length] = newItem`
- **D.** `items.splice(items.length, 0, newItem)`

**Giải thích:** Phương án đúng tạo mảng mới từ state trước và cập nhật qua setter. `push`, gán phần tử và `splice` đều thay đổi trực tiếp mảng hiện tại, không phải cách cập nhật state phù hợp.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #10 ❌ REJECTED — WEAK_DISTRACTORS

Một component render danh sách sản phẩm có thể được sắp xếp lại. Mỗi sản phẩm có `id` duy nhất và ổn định. Nên dùng giá trị nào làm `key` cho từng phần tử danh sách?

- **A.** `product.id` **← đáp án**
- **B.** Chỉ số hiện tại trong mảng
- **C.** Một số ngẫu nhiên mới ở mỗi lần render
- **D.** Thời điểm hiện tại ở mỗi lần render

**Giải thích:** `product.id` giúp React nhận diện cùng một sản phẩm qua các lần sắp xếp. Chỉ số thay đổi theo vị trí, còn số ngẫu nhiên và thời điểm không ổn định giữa các lần render.

> Validator tự giải ra: A · độ khó ước lượng `EASY` · ghi chú: Phương án C và D gần như trùng nhau: cả hai đều tạo key thay đổi theo mỗi lần render.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #11 ✅ VALIDATED

Một `useEffect` đăng ký event listener trên `window`. Cách thông thường để gỡ listener khi effect được dọn dẹp là gì?

- **A.** Trả về một hàm cleanup từ `useEffect` để gọi `removeEventListener`. **← đáp án**
- **B.** Gọi `removeEventListener` trong JSX của component.
- **C.** Trả về listener trực tiếp từ component thay vì JSX.
- **D.** Gọi `setState` mỗi khi listener được kích hoạt.

**Giải thích:** React gọi hàm cleanup do effect trả về khi cần dọn dẹp effect. JSX không phải nơi quản lý cleanup, component không trả listener thay JSX, và cập nhật state không gỡ event listener.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #12 ✅ VALIDATED

Component cha truyền `title` cho component con qua props. Nếu component con cần yêu cầu đổi `title`, cách nào phù hợp với luồng dữ liệu của React?

- **A.** Cha truyền một callback để con gọi với giá trị mới. **← đáp án**
- **B.** Con gán trực tiếp giá trị mới vào `props.title`.
- **C.** Con thay đổi `title` bằng cách sửa JSX đã render trong DOM.
- **D.** Con khai báo lại props để thay thế state của cha.

**Giải thích:** Cha có thể sở hữu state và truyền callback cho con để yêu cầu cập nhật. Props là dữ liệu đầu vào không nên bị mutate; sửa DOM hoặc khai báo lại props không cập nhật state của cha theo luồng dữ liệu React.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Vue.js · HARD


#### #13 ✅ VALIDATED

Trong Vue 3, xét đoạn mã sau trong `setup`:
```js
const state = reactive({ count: 0 })
const { count } = state
const doubled = computed(() => count * 2)
state.count++
```
Sau đó đọc `doubled.value`. Giá trị là gì và vì sao?

- **A.** `0`, vì destructuring đã lấy giá trị số không còn liên kết reactive với `state.count`. **← đáp án**
- **B.** `2`, vì mọi biến lấy từ `reactive` đều tự động trở thành ref.
- **C.** `2`, vì `computed` luôn đọc lại toàn bộ đối tượng `state`.
- **D.** `0`, vì `computed` chỉ có thể được đánh giá một lần khi khai báo.

**Giải thích:** `count` là số 0 được lấy ra khi destructuring, không phải ref liên kết với property. `computed` theo dõi các reactive dependency được đọc trong getter, nhưng ở đây getter chỉ đọc biến số đó. Computed không tự biến biến này thành ref, không đọc toàn bộ `state`, và có thể đánh giá lại khi dependency reactive thay đổi.

> Validator tự giải ra: A · độ khó ước lượng `HARD`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #14 ✅ VALIDATED

Trong Vue 3, một component có `const filters = reactive({ range: { min: 0 } })` và đăng ký `watch(filters, (newValue, oldValue) => { /* ... */ })`. Sau đó nó thực hiện `filters.range.min = 5`, không thay toàn bộ object. Khi callback chạy, nhận định nào đúng về hai tham số?

- **A.** Cả hai trỏ đến cùng object reactive và đều quan sát `range.min` bằng 5. **← đáp án**
- **B.** `newValue.range.min` là 5, còn `oldValue.range.min` là bản sao tự động có giá trị 0.
- **C.** Cả hai là các object độc lập vì `watch` luôn clone giá trị.
- **D.** Callback không chạy vì watch trên object reactive chỉ theo dõi tham chiếu gốc.

**Giải thích:** Watch trực tiếp một reactive object theo dõi thay đổi lồng nhau, nhưng không tự clone snapshot trước thay đổi; khi mutate lồng nhau, `newValue` và `oldValue` là cùng object. Do đó không có bản sao cũ tự động, và callback vẫn chạy.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #15 ✅ VALIDATED

Trong Vue 3, một watcher lấy dữ liệu tìm kiếm bất đồng bộ mỗi khi `query` thay đổi. Request cho query cũ có thể hoàn thành sau request cho query mới. Chỉ xét việc tránh ghi kết quả cũ vào state khi watcher vẫn còn hoạt động. Cách nào phù hợp?

- **A.** Dùng `onCleanup` của watcher để đánh dấu lần chạy cũ đã hết hiệu lực và kiểm tra dấu đó trước khi ghi kết quả. **← đáp án**
- **B.** Đặt `deep: true` cho watcher để đảm bảo response về đúng thứ tự.
- **C.** Dùng `computed` cho kết quả để mọi request tự động hoàn thành theo thứ tự gửi.
- **D.** Đặt `flush: 'post'` để hủy tất cả request cũ trước khi request mới hoàn thành.

**Giải thích:** Cleanup có thể đánh dấu lần chạy trước không còn hiệu lực; khi response cũ về, kiểm tra dấu này ngăn nó ghi đè kết quả mới. `deep` thay đổi cách theo dõi dữ liệu, `computed` không đảm bảo thứ tự mạng, và `flush: 'post'` chỉ liên quan thời điểm chạy watcher so với cập nhật DOM, không tự hủy request.

> Validator tự giải ra: A · độ khó ước lượng `HARD`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Next.js · MEDIUM


#### #21 ✅ VALIDATED

Trong Next.js App Router, một trang cần đọc API key bí mật trên server để lấy danh sách sản phẩm, đồng thời cho phép người dùng lọc danh sách bằng nút bấm ngay trên trình duyệt. Cách tổ chức nào phù hợp?

- **A.** Lấy dữ liệu bằng Server Component, rồi truyền dữ liệu cần hiển thị cho Client Component xử lý bộ lọc. **← đáp án**
- **B.** Đặt API key trong Client Component và gọi API trực tiếp từ trình duyệt.
- **C.** Đặt toàn bộ trang trong Client Component và đọc API key từ biến môi trường không công khai.
- **D.** Lấy dữ liệu bằng Server Component và xử lý mọi lần bấm nút bằng biến cục bộ của component đó.

**Giải thích:** Server Component có thể dùng bí mật trên server; Client Component xử lý tương tác với dữ liệu được truyền xuống. Đưa key vào Client Component có thể làm lộ key. Biến môi trường không công khai không được cung cấp cho mã trình duyệt. Server Component không trực tiếp xử lý sự kiện bấm trong trình duyệt.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #22 ❌ REJECTED — MULTIPLE_CORRECT, UNCLEAR

Một Server Component trong Next.js App Router gọi fetch tới API nội bộ để lấy số dư hiện tại. Yêu cầu là mỗi lần component được render trên server, lời gọi fetch phải lấy dữ liệu mới thay vì dùng dữ liệu đã cache. Cấu hình nào đáp ứng yêu cầu này?

- **A.** fetch(url, { cache: 'no-store' }) **← đáp án**
- **B.** fetch(url, { cache: 'force-cache' })
- **C.** fetch(url, { next: { revalidate: 3600 } })
- **D.** fetch(url, { method: 'GET' })

**Giải thích:** cache: 'no-store' yêu cầu fetch không dùng cache dữ liệu. force-cache cho phép dùng cache; revalidate: 3600 cho phép dữ liệu cache tồn tại trong khoảng thời gian cấu hình; chỉ đặt method là GET không đảm bảo bỏ cache.

> Validator tự giải ra: A, D · độ khó ước lượng `MEDIUM` · ghi chú: Tùy phiên bản và cấu hình cache của Next.js, D cũng có thể không dùng cache theo mặc định. Cần nêu rõ phiên bản và cấu hình hoặc thay D để chỉ còn một đáp án đúng.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #23 ✅ VALIDATED

Trong Next.js App Router, cần tạo endpoint POST tại /api/orders để nhận JSON và trả về mã 201 khi tạo thành công. Cách triển khai nào phù hợp?

- **A.** Tạo app/api/orders/route.js, export async function POST(request), đọc request.json() và trả Response với status 201. **← đáp án**
- **B.** Tạo app/api/orders/page.js, export async function POST(request), rồi trả đối tượng JavaScript thông thường.
- **C.** Tạo app/api/orders/route.js, export async function GET(request), rồi dùng handler đó cho POST.
- **D.** Tạo app/api/orders/layout.js, export default function POST(request), rồi trả JSX với status 201.

**Giải thích:** Route Handler trong App Router dùng file route.js và export hàm theo HTTP method; hàm có thể đọc JSON và trả Response với status 201. page.js và layout.js phục vụ giao diện, không định nghĩa POST handler theo cách nêu. GET handler không xử lý yêu cầu POST.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #24 ✅ VALIDATED

Một trang chi tiết sản phẩm trong Next.js App Router truy vấn sản phẩm theo ID. Nếu truy vấn không tìm thấy sản phẩm, trang cần hiển thị giao diện not-found gần nhất của ứng dụng. Nên làm gì trong Server Component sau khi nhận kết quả rỗng?

- **A.** Gọi notFound() từ next/navigation. **← đáp án**
- **B.** Gọi redirect('/') từ next/navigation.
- **C.** Trả null để App Router tự phát hiện lỗi 404.
- **D.** Ném một Error thông thường để App Router chọn giao diện not-found.

**Giải thích:** notFound() báo cho App Router hiển thị giao diện not-found phù hợp. redirect('/') chuyển hướng sang trang chủ. Trả null không tự báo 404; Error thông thường đi theo cơ chế xử lý lỗi thay vì biểu thị tài nguyên không tồn tại.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Node.js · EASY


#### #25 ❌ REJECTED — ANSWER_LEAKED

Trong Node.js, API nào đọc một file bất đồng bộ và trả về Promise?

- **A.** readFile từ node:fs/promises. **← đáp án**
- **B.** readFileSync từ node:fs.
- **C.** createReadStream từ node:fs.
- **D.** statSync từ node:fs.

**Giải thích:** readFile từ node:fs/promises trả Promise chứa nội dung file. readFileSync đọc đồng bộ; createReadStream trả stream; statSync đọc metadata đồng bộ chứ không đọc nội dung file.

> Validator tự giải ra: A · độ khó ước lượng `EASY` · ghi chú: Chỉ A chứa cả tên thao tác đọc file và phần promises tương ứng trực tiếp với yêu cầu trong đề.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #26 ✅ VALIDATED

Một ứng dụng Node.js cần đọc biến môi trường PORT được cung cấp cho process. Biểu thức nào dùng để truy cập giá trị đó?

- **A.** process.env.PORT **← đáp án**
- **B.** process.argv.PORT
- **C.** global.config.PORT
- **D.** require.env.PORT

**Giải thích:** process.env chứa các biến môi trường của process. process.argv chứa các đối số dòng lệnh; global.config và require.env không phải API chuẩn để đọc biến môi trường.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #27 ❌ REJECTED — ANSWER_LEAKED

Khi cần xử lý một file rất lớn theo từng phần trong Node.js, API nào phù hợp để tạo luồng đọc file?

- **A.** fs.createReadStream() **← đáp án**
- **B.** fs.readFileSync()
- **C.** fs.writeFile()
- **D.** fs.stat()

**Giải thích:** fs.createReadStream() tạo readable stream để xử lý dữ liệu theo từng phần. readFileSync đọc toàn bộ nội dung đồng bộ; writeFile ghi dữ liệu; stat lấy metadata của file.

> Validator tự giải ra: A · độ khó ước lượng `EASY` · ghi chú: Cụm 'tạo luồng đọc file' tương ứng trực tiếp với tên createReadStream, giúp đoán đáp án mà không cần biết API.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #28 ✅ VALIDATED

Một EventEmitter trong Node.js phát sự kiện 'error' khi không có listener nào cho sự kiện đó. Điều gì xảy ra theo hành vi mặc định?

- **A.** Lỗi được ném ra và có thể làm process kết thúc nếu không được xử lý. **← đáp án**
- **B.** EventEmitter bỏ qua lỗi và tiếp tục thực thi bình thường.
- **C.** EventEmitter tự đăng ký một listener để ghi log lỗi.
- **D.** Sự kiện được tự động chuyển thành một Promise bị reject.

**Giải thích:** Sự kiện 'error' không có listener khiến lỗi được ném ra; nếu không được xử lý, process thường kết thúc. Node.js không tự bỏ qua lỗi, đăng ký listener ghi log hay chuyển sự kiện đó thành Promise bị reject.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #86 ✅ VALIDATED

Một HTTP server Node.js chạy JavaScript trên một event loop. Nếu handler thực hiện một phép tính đồng bộ rất lâu trên thread đó, điều gì xảy ra với các request khác trong cùng process?

- **A.** Các callback của request khác phải chờ event loop được giải phóng. **← đáp án**
- **B.** Các callback của request khác tự động chạy trên worker thread riêng.
- **C.** Các request khác được xử lý ngay vì mỗi request có event loop riêng.
- **D.** Các request khác tự động chuyển sang process Node.js mới.

**Giải thích:** Phép tính đồng bộ chiếm thread của event loop, làm các callback khác phải chờ. Node.js không tự tạo worker thread, event loop riêng hay process mới cho từng request.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #87 ✅ VALIDATED

Trong một file CommonJS của Node.js, cách nào xuất hàm `calculate` để file khác có thể lấy bằng `require()`?

- **A.** `module.exports = calculate;` **← đáp án**
- **B.** `module.imports = calculate;`
- **C.** `require.exports = calculate;`
- **D.** `process.exports = calculate;`

**Giải thích:** CommonJS sử dụng `module.exports` làm giá trị được trả về bởi `require()`. Các thuộc tính `module.imports`, `require.exports` và `process.exports` không phải cơ chế xuất module CommonJS.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Python · EASY


#### #29 ✅ VALIDATED

Trong Python, từ khóa nào tạo generator khi xuất hiện trong thân một hàm?

- **A.** yield **← đáp án**
- **B.** return
- **C.** await
- **D.** raise

**Giải thích:** yield làm hàm trở thành generator function. return kết thúc hàm; await chờ một awaitable trong async function; raise phát sinh exception.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #30 ✅ VALIDATED

Trong Python, cách nào mở file văn bản để đọc và tự đóng file khi rời khỏi khối, kể cả khi có exception?

- **A.** with open('data.txt', 'r') as f: **← đáp án**
- **B.** if open('data.txt', 'r') as f:
- **C.** for open('data.txt', 'r') as f:
- **D.** try open('data.txt', 'r') as f:

**Giải thích:** Câu lệnh with dùng context manager của file để bảo đảm đóng file khi rời khối. Các dạng if, for và try được viết trong các lựa chọn còn lại không phải cú pháp hợp lệ để thực hiện việc này.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #31 ✅ VALIDATED

Trong Python, kiểu dữ liệu dựng sẵn nào không thể thay đổi nội dung sau khi được tạo?

- **A.** tuple **← đáp án**
- **B.** list
- **C.** dict
- **D.** set

**Giải thích:** tuple là immutable: không thể thay thế hoặc thêm phần tử vào chính tuple. list, dict và set đều có thể được thay đổi sau khi tạo.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #32 ✅ VALIDATED

Trong Python, biểu thức nào tạo một set rỗng?

- **A.** set() **← đáp án**
- **B.** {}
- **C.** []
- **D.** ()

**Giải thích:** set() tạo set rỗng. {} tạo dict rỗng, [] tạo list rỗng và () tạo tuple rỗng.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Go · MEDIUM


#### #33 ✅ VALIDATED

Trong Go, map `counts := map[string]int{"a": 0}` có thể chứa giá trị 0 hợp lệ. Cách nào phân biệt key `"a"` có mặt với key không có mặt?

- **A.** Dùng `value, ok := counts["a"]` và kiểm tra `ok`. **← đáp án**
- **B.** Dùng `value := counts["a"]` và kiểm tra `value == 0`.
- **C.** Dùng `len(counts["a"])` và kiểm tra kết quả khác 0.
- **D.** Dùng `counts["a"] == nil` để kiểm tra key có mặt.

**Giải thích:** Phép truy cập map dạng hai giá trị trả về giá trị và boolean cho biết key có mặt. Chỉ kiểm tra giá trị 0 không phân biệt được key vắng mặt với key có giá trị 0. Giá trị int không dùng được với len và không so sánh được với nil.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #34 ✅ VALIDATED

Đoạn Go sau in ra gì?
```go
s := []int{1, 2, 3}
t := s[:2]
t[0] = 9
fmt.Println(s[0], len(t))
```

- **A.** 9 2 **← đáp án**
- **B.** 1 2
- **C.** 9 3
- **D.** 1 3

**Giải thích:** t là slice chia sẻ underlying array với s, nên gán t[0] cũng thay đổi s[0] thành 9. Biểu thức s[:2] tạo slice có độ dài 2, không phải 3; nó không sao chép các phần tử.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #35 ✅ VALIDATED

Trong một hàm Go xử lý nhiều file, mỗi vòng lặp mở một file, đọc xong rồi chuyển sang file tiếp theo. Hàm có thể xử lý hàng nghìn file. Nếu đặt `defer f.Close()` ngay sau mỗi lần mở thành công, vấn đề nào có thể xảy ra?

- **A.** Các file vẫn mở cho đến khi hàm bao quanh return, có thể làm cạn file descriptor. **← đáp án**
- **B.** File bị đóng ngay sau lệnh defer, khiến thao tác đọc tiếp theo thất bại.
- **C.** Chỉ file cuối cùng được đóng vì các lệnh defer trước bị ghi đè.
- **D.** Mỗi lệnh defer tự tạo một goroutine để đóng file bất đồng bộ.

**Giải thích:** Các lời gọi defer chạy khi hàm bao quanh return, nên nhiều file có thể cùng mở và làm cạn file descriptor. Defer không đóng ngay, không ghi đè các defer trước và không tự tạo goroutine. Có thể đóng sau mỗi lần xử lý hoặc đặt xử lý từng file trong hàm riêng.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · JavaScript · MEDIUM


#### #39 ✅ VALIDATED

Trong JavaScript, đoạn code sau ghi ra console theo thứ tự nào?

```javascript
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');
```

- **A.** A, D, C, B **← đáp án**
- **B.** A, D, B, C
- **C.** A, C, D, B
- **D.** A, B, C, D

**Giải thích:** A và D chạy đồng bộ. Callback của Promise là microtask nên chạy sau code đồng bộ và trước callback của setTimeout. Vì vậy A, D, C, B đúng; các thứ tự còn lại lần lượt đặt timer trước microtask, đặt microtask trước code đồng bộ, hoặc đặt timer trước cả code đồng bộ.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #40 ✅ VALIDATED

Đoạn code sau ghi ra console kết quả nào?

```javascript
const callbacks = [];
for (var i = 0; i < 3; i++) {
  callbacks.push(() => i);
}
console.log(callbacks.map(fn => fn()));
```

- **A.** [3, 3, 3] **← đáp án**
- **B.** [0, 1, 2]
- **C.** [2, 2, 2]
- **D.** [0, 0, 0]

**Giải thích:** Các callback cùng đóng trên một binding i được khai báo bằng var; khi chúng được gọi, vòng lặp đã kết thúc và i bằng 3. [0, 1, 2] là kết quả thường thấy khi dùng let trong vòng lặp. [2, 2, 2] bỏ qua bước tăng cuối cùng; [0, 0, 0] giả định giá trị được lưu riêng khi tạo callback.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #41 ✅ VALIDATED

Một hàm nhận cấu hình `timeout` theo mili giây. Giá trị 0 có nghĩa hợp lệ là không chờ; chỉ khi giá trị là `null` hoặc `undefined` mới dùng mặc định 5000. Biểu thức nào đáp ứng yêu cầu?

- **A.** const timeout = config.timeout ?? 5000; **← đáp án**
- **B.** const timeout = config.timeout || 5000;
- **C.** const timeout = config.timeout && 5000;
- **D.** const timeout = config.timeout === undefined ? 5000 : config.timeout;

**Giải thích:** `??` chỉ dùng giá trị bên phải khi bên trái là null hoặc undefined, nên giữ được 0. `||` thay cả 0 bằng 5000; `&&` không áp dụng mặc định khi giá trị null hoặc undefined; phép kiểm tra undefined không thay null.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #42 ✅ VALIDATED

Giả sử `p1` và `p3` là các Promise sẽ hoàn thành thành công, còn `p2` reject với lỗi `err`. Kết quả của `Promise.all([p1, p2, p3])` là gì?

- **A.** Promise kết quả reject với err. **← đáp án**
- **B.** Promise kết quả resolve với mảng gồm các kết quả thành công.
- **C.** Promise kết quả resolve với mảng gồm cả giá trị và err.
- **D.** Promise kết quả tự động hủy p1 và p3 rồi reject với err.

**Giải thích:** `Promise.all` reject khi một Promise đầu vào reject, với lý do reject đó. Nó không resolve với chỉ các kết quả thành công hay với một mảng chứa cả lỗi; nó cũng không tự động hủy các Promise còn lại.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · TypeScript · HARD


#### #43 ✅ VALIDATED

Với `strict: true`, xét đoạn TypeScript sau:

```typescript
type User = { id: number; email: string };
function read(user: User, key: keyof User) {
  return user[key];
}
const email: string = read({ id: 1, email: 'a@example.com' }, 'email');
```

Đoạn code báo lỗi ở phép gán cuối. Cách sửa chữ ký hàm nào giữ nguyên thân hàm và cho phép kiểu trả về phụ thuộc vào key được truyền vào?

- **A.** function read<K extends keyof User>(user: User, key: K): User[K] **← đáp án**
- **B.** function read(user: User, key: keyof User): User[keyof User]
- **C.** function read(user: User, key: string): User[keyof User]
- **D.** function read(user: User, key: keyof User): number & string

**Giải thích:** Generic K ghi nhận key cụ thể, nên User[K] là string khi key là 'email'. User[keyof User] vẫn là number | string. Key kiểu string quá rộng để index User một cách an toàn. number & string không mô tả giá trị của hai thuộc tính và không phù hợp với thân hàm.

> Validator tự giải ra: A · độ khó ước lượng `HARD`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #44 ✅ VALIDATED

Giả sử bật `strictFunctionTypes` và các hàm sau được khai báo dưới dạng function type, không phải method:

```typescript
type Animal = { name: string };
type Dog = Animal & { bark(): void };
declare let handleAnimal: (value: Animal) => void;
declare let handleDog: (value: Dog) => void;
```

Nhận định nào đúng về hai phép gán `handleDog = handleAnimal` và `handleAnimal = handleDog`?

- **A.** Chỉ phép gán handleDog = handleAnimal hợp lệ. **← đáp án**
- **B.** Chỉ phép gán handleAnimal = handleDog hợp lệ.
- **C.** Cả hai phép gán đều hợp lệ.
- **D.** Không phép gán nào hợp lệ.

**Giải thích:** Hàm xử lý mọi Animal cũng xử lý được Dog, nên có thể gán vào handleDog. Hàm chỉ xử lý Dog có thể gọi bark và không an toàn khi dùng để xử lý Animal bất kỳ, nên phép gán ngược lại bị từ chối. Vì vậy các lựa chọn cho rằng chỉ phép ngược hợp lệ, cả hai hợp lệ hoặc cả hai không hợp lệ đều sai.

> Validator tự giải ra: A · độ khó ước lượng `HARD`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #45 ✅ VALIDATED

Xét conditional type sau trong TypeScript:

```typescript
type Unwrap<T> = T extends Promise<infer U> ? U : T;
type Result = Unwrap<Promise<string> | number>;
```

`Result` tương đương với kiểu nào?

- **A.** string | number **← đáp án**
- **B.** Promise<string> | number
- **C.** string & number
- **D.** Promise<string | number>

**Giải thích:** T là type parameter đứng trực tiếp bên trái `extends`, nên conditional type phân phối trên union: Promise<string> thành string, còn number giữ nguyên. Vì thế kết quả là string | number, không phải union ban đầu, intersection, hay một Promise mới bao chứa union.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Độ khó ước tính là MEDIUM, thấp hơn nhãn HARD.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #46 ✅ VALIDATED

Với `strict: true`, đoạn code sau báo lỗi tại `const remaining: never = action`:

```typescript
type Action =
  | { kind: 'add'; value: number }
  | { kind: 'reset' }
  | { kind: 'remove'; id: string };

function describe(action: Action): string {
  switch (action.kind) {
    case 'add': return `add ${action.value}`;
    case 'reset': return 'reset';
    default: {
      const remaining: never = action;
      return remaining;
    }
  }
}
```

Cách sửa nào vừa xử lý đầy đủ các trường hợp hiện tại vừa giữ kiểm tra exhaustiveness cho các biến thể có thể được thêm sau này?

- **A.** Thêm `case 'remove': return `remove ${action.id}`;` trước default. **← đáp án**
- **B.** Đổi kiểu của remaining từ never thành Action trong default.
- **C.** Giữ nguyên switch và ép action thành never bằng `action as never`.
- **D.** Xóa default và trả về chuỗi rỗng sau switch.

**Giải thích:** Thêm case remove xử lý biến thể còn thiếu; default vẫn yêu cầu action là never và sẽ báo lỗi nếu sau này có biến thể chưa xử lý. Đổi kiểu remaining hoặc ép kiểu làm mất kiểm tra đó. Trả về chuỗi rỗng sau switch che trường hợp chưa xử lý thay vì duy trì kiểm tra exhaustiveness.

> Validator tự giải ra: A · độ khó ước lượng `HARD`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · REST API · EASY


#### #47 ✅ VALIDATED

Client muốn lấy thông tin một sản phẩm hiện có mà không yêu cầu thay đổi sản phẩm. HTTP method nào phù hợp nhất?

- **A.** GET **← đáp án**
- **B.** POST
- **C.** PUT
- **D.** DELETE

**Giải thích:** GET dùng để lấy representation của tài nguyên. POST thường gửi dữ liệu để tạo hoặc xử lý; PUT dùng để tạo hoặc thay thế representation tại URI đích; DELETE yêu cầu xóa tài nguyên.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #48 ✅ VALIDATED

Một yêu cầu tạo tài nguyên đã thành công và server đã tạo tài nguyên mới. HTTP status code nào phù hợp nhất để trả về?

- **A.** 201 Created **← đáp án**
- **B.** 304 Not Modified
- **C.** 400 Bad Request
- **D.** 404 Not Found

**Giải thích:** 201 Created biểu thị yêu cầu thành công và đã tạo tài nguyên. 304 liên quan đến conditional request khi representation không thay đổi; 400 biểu thị yêu cầu không hợp lệ; 404 biểu thị không tìm thấy tài nguyên.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #49 ✅ VALIDATED

Một client gọi GET đến URI của tài nguyên không tồn tại. Server không có lý do cần che giấu thông tin về tài nguyên. Status code nào phù hợp nhất?

- **A.** 404 Not Found **← đáp án**
- **B.** 200 OK
- **C.** 201 Created
- **D.** 204 No Content

**Giải thích:** 404 cho biết không tìm thấy tài nguyên đích. 200 biểu thị thành công, 201 biểu thị đã tạo tài nguyên, còn 204 biểu thị yêu cầu thành công nhưng không có nội dung trong response.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #50 ✅ VALIDATED

Trong một REST API, thành phần nào của HTTP response cho client biết định dạng của nội dung response, chẳng hạn JSON?

- **A.** Header Content-Type **← đáp án**
- **B.** Header Authorization
- **C.** HTTP method
- **D.** URI của request

**Giải thích:** Content-Type mô tả media type của nội dung response, ví dụ application/json. Authorization mang thông tin xác thực; method mô tả hành động của request; URI xác định tài nguyên đích chứ không xác định chắc chắn định dạng response.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · relational databases · EASY


#### #51 ❌ REJECTED — WEAK_DISTRACTORS

Trong bảng quan hệ, primary key có vai trò chính nào?

- **A.** Định danh duy nhất mỗi hàng trong bảng. **← đáp án**
- **B.** Sắp xếp các hàng theo thứ tự hiển thị mặc định.
- **C.** Lưu bản sao dữ liệu từ một bảng khác.
- **D.** Tự động mã hóa mọi cột trong bảng.

**Giải thích:** Primary key định danh duy nhất mỗi hàng và không được chứa NULL. Nó không đảm bảo thứ tự kết quả truy vấn, không có chức năng sao chép bảng và không tự động mã hóa dữ liệu.

> Validator tự giải ra: A · độ khó ước lượng `EASY` · ghi chú: Phương án D về tự động mã hóa mọi cột không phải phương án nhiễu hợp lý cho vai trò của primary key.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #52 ✅ VALIDATED

Một foreign key từ `orders.customer_id` tham chiếu `customers.id` chủ yếu dùng để đảm bảo điều gì đối với các giá trị `customer_id` không NULL?

- **A.** Giá trị đó phải tham chiếu đến một customer tồn tại. **← đáp án**
- **B.** Giá trị đó phải xuất hiện tối đa một lần trong orders.
- **C.** Giá trị đó phải lớn hơn mọi giá trị customer_id trước đó.
- **D.** Giá trị đó phải giống tên của customer tương ứng.

**Giải thích:** Foreign key bảo đảm giá trị không NULL tham chiếu đến khóa tồn tại trong bảng được tham chiếu. Nó không tự yêu cầu tính duy nhất trong orders, thứ tự tăng hay sự trùng khớp với tên customer.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #53 ✅ VALIDATED

Một truy vấn dùng `INNER JOIN` giữa hai bảng theo điều kiện nối. Những hàng nào xuất hiện trong kết quả?

- **A.** Các cặp hàng thỏa mãn điều kiện nối. **← đáp án**
- **B.** Mọi hàng của bảng bên trái, kể cả khi không có hàng khớp.
- **C.** Mọi hàng của bảng bên phải, kể cả khi không có hàng khớp.
- **D.** Mọi hàng không có kết quả khớp ở bảng còn lại.

**Giải thích:** INNER JOIN chỉ trả về các cặp hàng thỏa mãn điều kiện nối. Việc giữ hàng không khớp bên trái hoặc bên phải tương ứng với hành vi của outer join, không phải INNER JOIN. INNER JOIN cũng không chọn riêng các hàng không khớp.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #88 ✅ VALIDATED

Một transaction cập nhật hai bảng, sau đó ứng dụng quyết định hủy toàn bộ thay đổi trước khi commit. Lệnh SQL nào thực hiện việc này?

- **A.** `ROLLBACK` **← đáp án**
- **B.** `COMMIT`
- **C.** `DELETE`
- **D.** `SAVEPOINT`

**Giải thích:** `ROLLBACK` hủy các thay đổi chưa commit trong transaction. `COMMIT` xác nhận thay đổi; `DELETE` xóa các hàng theo câu lệnh; `SAVEPOINT` chỉ đặt một điểm trong transaction để có thể rollback một phần sau đó.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #89 ✅ VALIDATED

Một bảng lớn thường được truy vấn để tìm các hàng theo giá trị của cột `email`. Thêm index phù hợp trên `email` chủ yếu nhằm mục đích gì?

- **A.** Giúp database tìm các hàng phù hợp mà không nhất thiết phải quét toàn bộ bảng. **← đáp án**
- **B.** Đảm bảo mọi giá trị `email` đều khác nhau dù index không được khai báo UNIQUE.
- **C.** Tự động mã hóa giá trị `email` được lưu trong bảng.
- **D.** Đảm bảo kết quả mọi truy vấn luôn được sắp xếp theo `email`.

**Giải thích:** Index có thể giúp bộ tối ưu tìm hàng mà không quét toàn bộ bảng. Index thông thường không đảm bảo tính duy nhất; index cũng không tự mã hóa dữ liệu. Thứ tự kết quả chỉ được đảm bảo khi truy vấn có `ORDER BY` phù hợp.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · NoSQL databases · EASY


#### #54 ✅ VALIDATED

Trong một cơ sở dữ liệu NoSQL phân tán, partition key thường được dùng để làm gì?

- **A.** Xác định partition lưu trữ hoặc định tuyến dữ liệu của một bản ghi. **← đáp án**
- **B.** Mã hóa nội dung của bản ghi trước khi lưu trữ.
- **C.** Xác định thời gian hết hạn của mọi bản ghi trong collection.
- **D.** Đảm bảo mọi truy vấn đều trả về dữ liệu mới nhất.

**Giải thích:** Partition key dùng để phân bố hoặc định tuyến dữ liệu tới partition. Nó không tự mã hóa dữ liệu, đặt thời gian hết hạn hay bảo đảm mọi truy vấn đọc dữ liệu mới nhất.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #55 ✅ VALIDATED

Trong document database, embedding dữ liệu thường có nghĩa là gì?

- **A.** Lưu dữ liệu liên quan dưới dạng cấu trúc lồng nhau trong cùng document. **← đáp án**
- **B.** Lưu dữ liệu liên quan trong các document riêng và chỉ lưu ID tham chiếu.
- **C.** Chia một document thành nhiều partition theo thời gian ghi.
- **D.** Sao chép toàn bộ collection sang một cụm cơ sở dữ liệu khác.

**Giải thích:** Embedding đặt dữ liệu liên quan trong cùng document. Lưu ID là referencing; chia partition là phân vùng; sao chép collection là replication.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #56 ✅ VALIDATED

Eventual consistency cho phép điều gì xảy ra sau khi một bản ghi được cập nhật?

- **A.** Một số lần đọc có thể tạm thời trả về phiên bản cũ. **← đáp án**
- **B.** Mọi lần đọc ngay lập tức phải trả về phiên bản mới.
- **C.** Mọi bản sao phải từ chối đọc cho đến khi được cập nhật.
- **D.** Dữ liệu cũ được giữ vĩnh viễn trên tất cả bản sao.

**Giải thích:** Eventual consistency cho phép các bản sao tạm thời khác nhau, nên một lần đọc có thể thấy dữ liệu cũ. Nó không yêu cầu mọi lần đọc thấy ngay dữ liệu mới, không bắt buộc từ chối đọc và không có nghĩa dữ liệu cũ tồn tại vĩnh viễn trên mọi bản sao.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #57 ✅ VALIDATED

Trong một key-value store hỗ trợ TTL, TTL của một key dùng để xác định điều gì?

- **A.** Khoảng thời gian key có hiệu lực trước khi hết hạn. **← đáp án**
- **B.** Số lượng bản sao tối đa được tạo cho key.
- **C.** Kích thước tối đa của value gắn với key.
- **D.** Số lần tối đa client được đọc key.

**Giải thích:** TTL quy định thời gian sống của key. Nó không quy định số bản sao, kích thước value hoặc số lần đọc.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · API security · MEDIUM


#### #58 ✅ VALIDATED

API GET /orders/{id} yêu cầu đăng nhập. Một người dùng đã đăng nhập đổi id trong URL và đọc được đơn hàng của tài khoản khác. Thay đổi nào xử lý trực tiếp lỗ hổng này?

- **A.** Kiểm tra quyền truy cập của người dùng hiện tại đối với đơn hàng được yêu cầu. **← đáp án**
- **B.** Chuyển id đơn hàng từ URL sang một header của request.
- **C.** Yêu cầu client gửi thêm timestamp trong mỗi request.
- **D.** Ẩn id đơn hàng khỏi giao diện hiển thị cho người dùng.

**Giải thích:** Kiểm tra authorization trên từng đơn hàng ngăn truy cập trái phép. Chuyển hoặc ẩn ID không ngăn client tự gửi ID khác; timestamp cũng không xác định quyền đối với đơn hàng.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #59 ✅ VALIDATED

Một API tìm người dùng xây dựng SQL bằng cách nối trực tiếp giá trị tham số email từ request vào chuỗi truy vấn. Cách nào giảm nguy cơ SQL injection tại điểm này?

- **A.** Dùng parameterized query và truyền email như một giá trị tham số. **← đáp án**
- **B.** Mã hóa URL của email trước khi nối vào chuỗi SQL.
- **C.** Chuyển email sang chữ thường trước khi nối vào chuỗi SQL.
- **D.** Giới hạn API chỉ chấp nhận request có header Content-Type.

**Giải thích:** Parameterized query tách giá trị đầu vào khỏi cấu trúc SQL. URL encoding, chuyển chữ thường và kiểm tra Content-Type không ngăn giá trị đầu vào bị diễn giải như cú pháp SQL.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #60 ❌ REJECTED — WEAK_DISTRACTORS

Endpoint đăng nhập bị thử mật khẩu liên tục từ nhiều địa chỉ IP cho cùng một tài khoản. Biện pháp nào phù hợp nhất để hạn chế kiểu tấn công này mà vẫn cho phép xử lý các lần đăng nhập hợp lệ?

- **A.** Giới hạn số lần đăng nhập thất bại theo tài khoản trong một khoảng thời gian, kết hợp theo dõi IP. **← đáp án**
- **B.** Chỉ giới hạn số request theo từng IP mà không theo dõi tài khoản.
- **C.** Trả về thông tin chi tiết cho biết mật khẩu đã sai ở ký tự nào.
- **D.** Cho phép thử không giới hạn nếu mỗi request dùng một IP khác.

**Giải thích:** Giới hạn theo tài khoản xử lý được các lần thử phân tán qua nhiều IP; theo dõi IP bổ sung tín hiệu. Chỉ giới hạn theo IP dễ bị vượt qua bằng nhiều IP. Tiết lộ chi tiết mật khẩu sai hoặc cho thử không giới hạn làm tăng rủi ro.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án C và D không hợp lý: chúng trực tiếp hỗ trợ kẻ tấn công thay vì hạn chế thử mật khẩu.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #61 ✅ VALIDATED

Endpoint cập nhật hồ sơ tự động ánh xạ mọi trường trong JSON request vào đối tượng người dùng. Client gửi thêm trường role và thay đổi được quyền của mình. Cách sửa nào phù hợp nhất?

- **A.** Chỉ ánh xạ các trường hồ sơ được phép và xử lý thay đổi role qua luồng có authorization riêng. **← đáp án**
- **B.** Ẩn trường role trên giao diện nhưng tiếp tục ánh xạ toàn bộ JSON.
- **C.** Đổi tên trường role trong JSON nhưng vẫn cho client cập nhật trường đó.
- **D.** Chấp nhận trường role nếu request có Content-Type là application/json.

**Giải thích:** Allowlist trường cập nhật ngăn mass assignment; thay đổi role cần authorization riêng. Ẩn hoặc đổi tên trường không ngăn request tự tạo, còn Content-Type không chứng minh quyền thay đổi role.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · OAuth · EASY


#### #62 ✅ VALIDATED

Trong OAuth, access token được client sử dụng chủ yếu để làm gì?

- **A.** Gọi protected resource theo quyền được cấp. **← đáp án**
- **B.** Thay thế mật khẩu của authorization server.
- **C.** Mã hóa mọi dữ liệu được lưu trên resource server.
- **D.** Đăng ký một client mới với authorization server.

**Giải thích:** Client trình access token để truy cập protected resource theo quyền được cấp. Token không phải mật khẩu của authorization server, không tự mã hóa dữ liệu lưu trữ và không có chức năng mặc định là đăng ký client.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #63 ✅ VALIDATED

Trong OAuth, vai trò chính của authorization server là gì?

- **A.** Xử lý việc cấp quyền và phát hành token cho client. **← đáp án**
- **B.** Lưu và phục vụ mọi protected resource cho client.
- **C.** Hiển thị dữ liệu của resource server cho người dùng.
- **D.** Thay client thực hiện mọi request tới resource server.

**Giải thích:** Authorization server xử lý cấp quyền và phát hành token. Resource server bảo vệ và phục vụ resource; giao diện thuộc ứng dụng client; client không mặc nhiên ủy thác mọi request cho authorization server.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #64 ✅ VALIDATED

Trong OAuth, scope thường biểu thị điều gì?

- **A.** Phạm vi quyền truy cập được yêu cầu hoặc được cấp cho client. **← đáp án**
- **B.** Địa chỉ mạng của resource server đang hoạt động.
- **C.** Thời điểm chính xác access token được phát hành.
- **D.** Mật khẩu dùng để xác thực resource owner.

**Giải thích:** Scope mô tả phạm vi quyền truy cập. Nó không phải địa chỉ mạng, thời điểm phát hành token hay mật khẩu của resource owner.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #65 ❌ REJECTED — WEAK_DISTRACTORS

PKCE trong OAuth Authorization Code flow chủ yếu giúp giảm nguy cơ nào?

- **A.** Authorization code bị chặn và đổi lấy token bởi bên không có code verifier. **← đáp án**
- **B.** Resource server trả về quá nhiều bản ghi trong một response.
- **C.** Mật khẩu cơ sở dữ liệu của resource server bị lưu sai định dạng.
- **D.** Access token hết hạn trong khi client đang chạy.

**Giải thích:** PKCE ràng buộc việc đổi authorization code với code verifier mà client tạo. Nó không kiểm soát kích thước response, định dạng mật khẩu cơ sở dữ liệu hay ngăn access token hết hạn.

> Validator tự giải ra: A · độ khó ước lượng `EASY` · ghi chú: Các phương án nhiễu không liên quan hợp lý đến mối đe dọa mà PKCE giải quyết.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · JWT · MEDIUM


#### #66 ❌ REJECTED — WEAK_DISTRACTORS

Một API nhận JWT có chữ ký bất đối xứng từ issuer đã tin cậy. Thư viện xác thực cho phép cấu hình thuật toán và key. Cách cấu hình nào phù hợp để xác minh chữ ký?

- **A.** Chỉ cho phép thuật toán đã thỏa thuận và dùng public key tin cậy của issuer. **← đáp án**
- **B.** Chấp nhận thuật toán bất kỳ được chỉ định trong header của token.
- **C.** Bỏ qua chữ ký nếu payload chứa đúng issuer mong đợi.
- **D.** Dùng chính payload của token làm key để xác minh chữ ký.

**Giải thích:** Cần giới hạn thuật toán được phép và xác minh bằng public key tin cậy của issuer. Header do bên gửi cung cấp không đủ để chọn tùy ý thuật toán; claim issuer không thay thế chữ ký; payload không phải key xác minh.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án D dùng chính payload làm khóa xác minh là phương án nhiễu không hợp lý.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #67 ✅ VALIDATED

Hai API cùng tin cậy một issuer. API A nhận được JWT có chữ ký hợp lệ và chưa hết hạn, nhưng claim aud của token chỉ dành cho API B. API A nên xử lý thế nào?

- **A.** Từ chối token vì audience không bao gồm API A. **← đáp án**
- **B.** Chấp nhận token vì chữ ký của issuer đã hợp lệ.
- **C.** Chấp nhận token nếu claim sub có giá trị không rỗng.
- **D.** Tự đổi aud thành API A rồi sử dụng token.

**Giải thích:** Chữ ký hợp lệ và thời hạn còn hiệu lực chưa đủ: API phải kiểm tra aud phù hợp. Một sub không rỗng không thay thế kiểm tra audience; tự sửa payload cũng không tạo được token hợp lệ cho API A.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #68 ❌ REJECTED — WEAK_DISTRACTORS

Một ứng dụng đặt số tài khoản nhạy cảm trong payload của JWT có chữ ký số nhưng không mã hóa, rồi gửi token qua client. Nhận định nào đúng?

- **A.** Client có thể đọc payload; chữ ký không bảo mật nội dung. **← đáp án**
- **B.** Client chỉ đọc được payload nếu biết private key ký token.
- **C.** Client không thể đọc payload vì chữ ký đã mã hóa dữ liệu.
- **D.** Client chỉ đọc được payload sau khi token hết hạn.

**Giải thích:** Payload của JWT có chữ ký nhưng không mã hóa có thể được giải mã và đọc; chữ ký bảo vệ tính toàn vẹn, không bảo mật nội dung. Không cần private key để đọc payload, và thời hạn token không quyết định khả năng đọc nội dung.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án D gắn khả năng đọc payload với thời điểm token hết hạn một cách vô lý.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #90 ✅ VALIDATED

Một API kiểm tra JWT với thời gian hiện tại là 12:05:00 UTC. Token có chữ ký hợp lệ nhưng claim `exp` tương ứng 12:04:30 UTC. API được cấu hình không cho phép sai lệch đồng hồ. API nên xử lý thế nào?

- **A.** Từ chối token vì thời gian hết hạn đã qua. **← đáp án**
- **B.** Chấp nhận token vì chữ ký vẫn hợp lệ.
- **C.** Chấp nhận token nếu claim `sub` có giá trị.
- **D.** Gia hạn token bằng cách cập nhật `exp` trong payload.

**Giải thích:** Token đã hết hạn nên phải bị từ chối khi không cho phép sai lệch đồng hồ. Chữ ký hợp lệ hoặc sự hiện diện của `sub` không thay thế kiểm tra `exp`. API không thể gia hạn token chỉ bằng cách sửa payload mà vẫn giữ chữ ký hợp lệ.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #91 ❌ REJECTED — UNCLEAR

Một hệ thống dùng access token JWT có chữ ký, còn hạn tối đa 30 phút. Yêu cầu là thu hồi ngay một token cụ thể mà không vô hiệu hóa các token khác. API có thể truy cập một kho dữ liệu chung khi xác thực. Cách nào đáp ứng yêu cầu?

- **A.** Lưu `jti` của token bị thu hồi vào denylist và kiểm tra denylist khi xác thực. **← đáp án**
- **B.** Chỉ kiểm tra chữ ký và `exp` của token ở mỗi request.
- **C.** Đổi signing key và từ chối tất cả token ký bằng key cũ.
- **D.** Xóa token khỏi bộ nhớ client nhưng không kiểm tra thêm ở API.

**Giải thích:** Denylist theo `jti`, với giả định mỗi token có `jti` duy nhất, cho phép API từ chối token cụ thể cho đến khi nó hết hạn. Chỉ kiểm tra chữ ký và `exp` không phát hiện việc thu hồi sớm. Đổi key cũng vô hiệu hóa các token khác dùng key cũ; xóa bản sao ở client không vô hiệu hóa các bản sao còn lại.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án A cần token có claim `jti` duy nhất, nhưng đề chưa nêu điều kiện này; `jti` không bắt buộc trong JWT.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #92 ✅ VALIDATED

Một API dùng JWT đã xác minh chữ ký, issuer, audience và thời hạn. Endpoint xóa dữ liệu chỉ cho phép token có claim `scope` chứa `data:delete`. Token nhận được hợp lệ nhưng chỉ có scope `data:read`. API nên làm gì?

- **A.** Từ chối thao tác vì token không có scope cần thiết. **← đáp án**
- **B.** Cho phép thao tác vì token đã qua kiểm tra chữ ký và thời hạn.
- **C.** Cho phép thao tác vì scope `data:read` cũng bao gồm quyền xóa.
- **D.** Tự thêm `data:delete` vào payload rồi tiếp tục xử lý.

**Giải thích:** Token hợp lệ vẫn cần được kiểm tra quyền cho thao tác cụ thể; `data:read` không cấp `data:delete`. Chữ ký và thời hạn hợp lệ không tự cấp quyền xóa. Tự sửa payload không cấp quyền hợp lệ và làm chữ ký không còn khớp.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · containerized deployments · MEDIUM


#### #69 ✅ VALIDATED

Một ứng dụng HTTP trong container Docker lắng nghe tại `127.0.0.1:8080`. Container được chạy với `-p 8080:8080`, nhưng máy host không truy cập được ứng dụng qua cổng 8080. Cách sửa phù hợp nhất là gì?

- **A.** Cho ứng dụng lắng nghe tại `0.0.0.0:8080` trong container. **← đáp án**
- **B.** Đổi ánh xạ cổng thành `-p 8080:80` và giữ nguyên ứng dụng.
- **C.** Thêm `EXPOSE 8080` vào Dockerfile và giữ nguyên ứng dụng.
- **D.** Cho ứng dụng lắng nghe tại `127.0.0.1:80` trong container.

**Giải thích:** Lắng nghe trên `0.0.0.0` cho phép ứng dụng nhận kết nối từ interface mạng của container, bao gồm kết nối được Docker chuyển tiếp. Đổi cổng đích sang 80 không khớp với cổng ứng dụng đang dùng. `EXPOSE` chỉ cung cấp metadata, không thay đổi địa chỉ lắng nghe. Lắng nghe trên `127.0.0.1:80` vẫn chỉ cho phép kết nối qua loopback của container và còn đổi cổng.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #70 ✅ VALIDATED

Một container cơ sở dữ liệu ghi dữ liệu vào `/var/lib/db`. Khi triển khai phiên bản image mới, container cũ bị xóa và container mới được tạo. Cách nào giúp dữ liệu tại đường dẫn đó tồn tại qua việc thay thế container trên cùng host?

- **A.** Gắn một Docker named volume vào `/var/lib/db` của cả hai container. **← đáp án**
- **B.** Ghi dữ liệu vào writable layer riêng của từng container.
- **C.** Khai báo cổng cơ sở dữ liệu bằng `EXPOSE` trong Dockerfile.
- **D.** Đặt restart policy cho container thành `always`.

**Giải thích:** Named volume có vòng đời độc lập với container và có thể được gắn lại vào container mới. Writable layer bị mất khi container bị xóa. `EXPOSE` mô tả cổng, không lưu dữ liệu. Restart policy khởi động lại container theo điều kiện nhất định nhưng không bảo toàn writable layer khi container bị thay thế.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #71 ❌ REJECTED — ANSWER_LEAKED, WEAK_DISTRACTORS

Một image production cho ứng dụng Go hiện chứa cả compiler, source code và binary sau khi build. Nhóm muốn giảm nội dung không cần thiết trong image chạy ứng dụng. Cách nào phù hợp nhất?

- **A.** Dùng multi-stage build và chỉ sao chép binary cùng các runtime dependency cần thiết sang stage cuối. **← đáp án**
- **B.** Dùng một stage duy nhất và đặt lệnh build sau lệnh `CMD`.
- **C.** Giữ toàn bộ compiler và source code nhưng thêm `EXPOSE` vào image.
- **D.** Đưa compiler và source code vào biến môi trường của container.

**Giải thích:** Multi-stage build tách môi trường build khỏi image cuối, chỉ đưa các artifact và dependency chạy thực sự cần thiết vào image production. Đặt lệnh build sau `CMD` không tự loại bỏ công cụ hay source. `EXPOSE` không giảm nội dung image. Biến môi trường không phải cách thay thế phù hợp cho compiler và source code.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: A dài và cụ thể hơn các lựa chọn khác; đưa compiler và mã nguồn vào biến môi trường không phải phương án giảm image hợp lý.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #72 ✅ VALIDATED

Trong Docker Compose, service `api` và service `db` cùng nằm trên một network mặc định. PostgreSQL trong `db` lắng nghe trên cổng 5432. Từ container `api`, ứng dụng nên dùng địa chỉ nào để kết nối tới PostgreSQL?

- **A.** `db:5432` **← đáp án**
- **B.** `localhost:5432`
- **C.** `api:5432`
- **D.** `0.0.0.0:5432`

**Giải thích:** Compose cung cấp DNS để các service trên cùng network tìm nhau bằng tên service, nên `db:5432` trỏ đến PostgreSQL. `localhost` trong `api` trỏ về chính container `api`; `api:5432` cũng trỏ đến service API. `0.0.0.0` thường dùng làm địa chỉ lắng nghe trên mọi interface, không phải tên đích để tìm service `db`.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · cloud architectures · MEDIUM


#### #73 ❌ REJECTED — WEAK_DISTRACTORS

Một API stateless chạy trên nhiều VM sau load balancer. CPU của các VM thường tăng cao khi lưu lượng tăng và giảm khi lưu lượng thấp. Cấu hình nào phù hợp nhất để tự động điều chỉnh số VM theo tải?

- **A.** Dùng autoscaling group với chính sách dựa trên CPU trung bình và giới hạn số VM tối thiểu, tối đa. **← đáp án**
- **B.** Dùng một VM cố định và tăng dung lượng object storage khi CPU cao.
- **C.** Dùng DNS với TTL dài để mỗi client giữ cùng một địa chỉ VM.
- **D.** Dùng một VM dự phòng chỉ được bật thủ công sau khi VM chính hỏng.

**Giải thích:** Autoscaling theo CPU có thể tăng hoặc giảm số VM trong các giới hạn đã đặt; load balancer phân phối request tới các instance. Tăng object storage không giải quyết tải CPU. DNS TTL dài không tự thêm năng lực xử lý. VM dự phòng bật thủ công xử lý sự cố chứ không tự điều chỉnh theo tải.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Tăng dung lượng object storage khi CPU cao không liên quan đến việc điều chỉnh số VM.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #74 ✅ VALIDATED

Một dịch vụ cần tiếp tục phục vụ khi toàn bộ một availability zone gặp sự cố. Dịch vụ dùng các instance ứng dụng stateless và một cơ sở dữ liệu managed hỗ trợ failover giữa các zone. Thiết kế nào đáp ứng mục tiêu này tốt nhất?

- **A.** Chạy instance ở ít nhất hai zone và cấu hình cơ sở dữ liệu có replica dự phòng cùng failover giữa các zone. **← đáp án**
- **B.** Chạy mọi instance và cơ sở dữ liệu trong một zone, đồng thời tăng kích thước instance.
- **C.** Chạy instance ở hai zone nhưng đặt cơ sở dữ liệu duy nhất trong một zone mà không có failover.
- **D.** Chạy một instance ứng dụng và lưu bản backup cơ sở dữ liệu trong cùng zone.

**Giải thích:** Phân bố ứng dụng và dự phòng cơ sở dữ liệu giữa các zone loại bỏ sự phụ thuộc vào một zone duy nhất, với điều kiện cơ chế failover được cấu hình phù hợp. Tăng kích thước instance trong một zone không bảo vệ khỏi sự cố cả zone. Chỉ phân bố ứng dụng vẫn để cơ sở dữ liệu là điểm lỗi. Backup cùng zone không cung cấp failover khi zone đó gặp sự cố.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #75 ❌ REJECTED — WEAK_DISTRACTORS

Một client đã được xác thực cần tải trực tiếp một tệp cụ thể lên private object storage mà không nhận cloud credential dài hạn. Backend đã kiểm tra quyền tải lên của client. Cách nào phù hợp nhất?

- **A.** Backend cấp presigned URL giới hạn thời gian cho thao tác upload vào object được chỉ định. **← đáp án**
- **B.** Backend gửi access key dài hạn có quyền ghi toàn bộ bucket cho client.
- **C.** Backend chuyển bucket sang public write để client tải tệp lên trực tiếp.
- **D.** Backend gửi tên bucket và yêu cầu client tự bỏ qua bước xác thực storage.

**Giải thích:** Presigned URL cấp quyền có giới hạn thời gian cho thao tác và object được ký mà không tiết lộ credential dài hạn. Access key có quyền rộng làm tăng rủi ro lộ quyền. Public write cho phép các bên không mong muốn ghi vào bucket. Tên bucket không phải quyền truy cập và client không thể tự bỏ qua xác thực của storage.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án yêu cầu client tự bỏ qua xác thực storage không phải một cách tích hợp khả thi.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #76 ✅ VALIDATED

Một API nhận yêu cầu tạo báo cáo mất vài phút. Client không cần nhận báo cáo ngay, nhưng cần có thể kiểm tra trạng thái sau đó. Kiến trúc nào phù hợp nhất để tránh giữ HTTP request mở trong suốt quá trình xử lý?

- **A.** Lưu job, đưa job vào queue, trả mã job và để worker xử lý bất đồng bộ. **← đáp án**
- **B.** Giữ request mở cho đến khi báo cáo hoàn tất rồi mới trả kết quả.
- **C.** Tăng timeout của load balancer và xử lý báo cáo ngay trong request.
- **D.** Trả kết quả thành công trước khi lưu job hoặc bắt đầu xử lý báo cáo.

**Giải thích:** Lưu job và đưa vào queue cho phép API trả mã job sớm, worker xử lý sau và client kiểm tra trạng thái. Giữ request mở hoặc chỉ tăng timeout vẫn phụ thuộc vào kết nối dài. Trả thành công trước khi lưu hay bắt đầu xử lý có thể làm mất yêu cầu mà client không biết.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #93 ✅ VALIDATED

Một website phục vụ ảnh sản phẩm công khai cho người dùng ở nhiều khu vực. Ảnh được lưu trong object storage ở một khu vực; cùng một ảnh được yêu cầu nhiều lần. Giải pháp nào phù hợp nhất để giảm độ trễ cho người dùng ở xa và giảm số lần đọc trực tiếp từ storage?

- **A.** Đặt CDN trước object storage và cấu hình cache cho các ảnh. **← đáp án**
- **B.** Tăng kích thước database chứa metadata của sản phẩm.
- **C.** Chuyển mỗi yêu cầu ảnh qua một VM tại cùng khu vực với storage.
- **D.** Tắt cache trên client và luôn đọc ảnh trực tiếp từ storage.

**Giải thích:** CDN cache nội dung tại các edge location, giảm độ trễ và số request đến origin. Tăng database metadata không cải thiện trực tiếp việc phân phối ảnh. VM ở cùng khu vực vẫn ở xa người dùng và không nhất thiết giảm lượt đọc storage; tắt cache làm tăng lượt đọc trực tiếp.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #94 ✅ VALIDATED

Một hệ thống lưu dữ liệu tại region chính và sao chép bất đồng bộ sang region dự phòng. Nếu region chính hỏng ngay sau khi một giao dịch được xác nhận nhưng trước khi thay đổi được sao chép, điều gì có thể xảy ra khi chuyển sang region dự phòng?

- **A.** Giao dịch đã xác nhận có thể không có ở region dự phòng. **← đáp án**
- **B.** Region dự phòng chắc chắn có giao dịch vì region chính đã xác nhận.
- **C.** Cả hai region chắc chắn tự động rollback giao dịch đã xác nhận.
- **D.** Sao chép bất đồng bộ đảm bảo không mất dữ liệu khi failover.

**Giải thích:** Sao chép bất đồng bộ có độ trễ nên dữ liệu đã xác nhận ở region chính có thể chưa đến region dự phòng. Vì vậy không thể đảm bảo giao dịch đã có ở region dự phòng hoặc đảm bảo không mất dữ liệu. Việc region chính gặp sự cố cũng không tự động khiến cả hai region rollback giao dịch đã xác nhận.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · Microservices · MEDIUM


#### #77 ✅ VALIDATED

Order service cập nhật đơn hàng trong database riêng rồi phải phát sự kiện `OrderCreated`. Nếu service lỗi sau khi commit đơn hàng nhưng trước khi publish, sự kiện có thể bị mất. Cách nào xử lý trực tiếp khoảng lỗi này?

- **A.** Ghi đơn hàng và bản ghi outbox trong cùng local transaction, rồi publish outbox bằng một tiến trình riêng. **← đáp án**
- **B.** Publish sự kiện trước rồi mới ghi đơn hàng, không cần cơ chế xử lý lỗi bổ sung.
- **C.** Ghi đơn hàng rồi publish sự kiện trong cùng một hàm, không dùng transaction.
- **D.** Tăng timeout của message broker trước khi ghi đơn hàng.

**Giải thích:** Transactional outbox đảm bảo bản ghi đơn hàng và ý định phát sự kiện cùng được commit; tiến trình riêng có thể thử publish lại. Publish trước có thể tạo sự kiện cho đơn hàng chưa được ghi. Đặt hai thao tác trong cùng hàm không khiến chúng atomic. Tăng timeout không khắc phục lỗi giữa commit và publish.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #78 ❌ REJECTED — ANSWER_LEAKED

Một payment consumer nhận message từ broker có cơ chế at-least-once delivery. Cùng một message thanh toán có thể được giao lại sau khi consumer xử lý xong nhưng trước khi xác nhận với broker. Cách nào giúp tránh tạo hai giao dịch thanh toán cho cùng message?

- **A.** Dùng message ID làm idempotency key và lưu kết quả xử lý sao cho việc kiểm tra và ghi nhận là atomic. **← đáp án**
- **B.** Tăng số consumer để message được xử lý nhanh hơn.
- **C.** Xác nhận message ngay khi nhận, trước khi thực hiện thanh toán.
- **D.** Thêm timestamp hiện tại vào mỗi lần xử lý để phân biệt các lần giao.

**Giải thích:** Idempotency key ổn định cùng việc kiểm tra và ghi nhận atomic cho phép nhận diện lần giao lại mà không tạo thêm giao dịch. Tăng số consumer không ngăn duplicate. Xác nhận trước khi xử lý có thể làm mất thanh toán nếu consumer lỗi. Timestamp mới cho mỗi lần xử lý khiến các lần giao lại khó được nhận ra là cùng một yêu cầu.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM` · ghi chú: Phương án A dài và mô tả kỹ thuật cụ thể hơn đáng kể so với các phương án còn lại.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #79 ✅ VALIDATED

Catalog service đồng bộ gọi Recommendation service cho mỗi request. Khi Recommendation service liên tục timeout, nhiều thread của Catalog bị giữ chờ và làm chậm toàn bộ API. Ngoài việc đặt timeout hợp lý, cơ chế nào giúp hạn chế các cuộc gọi tiếp tục đến dependency đang lỗi?

- **A.** Dùng circuit breaker để tạm ngừng gọi sau ngưỡng lỗi và thử phục hồi có kiểm soát. **← đáp án**
- **B.** Dùng retry không giới hạn ngay lập tức cho mỗi lần timeout.
- **C.** Tăng thời gian chờ vô hạn để dependency có thêm thời gian phản hồi.
- **D.** Gọi Recommendation service nhiều lần song song cho mỗi request.

**Giải thích:** Circuit breaker mở sau ngưỡng lỗi, giảm số cuộc gọi tới dependency đang lỗi và cho phép thử phục hồi có kiểm soát. Retry không giới hạn và gọi song song có thể làm tăng tải. Chờ vô hạn giữ tài nguyên lâu hơn và làm trầm trọng thêm tình trạng nghẽn.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #80 ✅ VALIDATED

Quy trình đặt hàng gồm tạo order, giữ hàng và thu tiền; mỗi bước thuộc một service với database riêng. Nếu thu tiền thất bại sau khi đã giữ hàng, hệ thống cần đưa quy trình về trạng thái nhất quán mà không dùng distributed transaction. Cách nào phù hợp?

- **A.** Dùng saga và thực hiện hành động bù để hủy giữ hàng khi bước thu tiền thất bại. **← đáp án**
- **B.** Để order ở trạng thái thành công vì bước giữ hàng đã hoàn tất.
- **C.** Rollback trực tiếp transaction của database giữ hàng từ service thu tiền.
- **D.** Lặp lại bước tạo order với một order ID mới mỗi khi thu tiền thất bại.

**Giải thích:** Saga điều phối các local transaction và dùng hành động bù, như hủy giữ hàng, khi bước sau thất bại. Đánh dấu thành công bỏ qua lỗi thu tiền. Service thu tiền không thể rollback trực tiếp một transaction đã commit trong database riêng của service khác. Tạo order mới có thể gây trùng và không giải phóng hàng đã giữ.

> Validator tự giải ra: A · độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### A · secure system integration · EASY


#### #81 ❌ REJECTED — WEAK_DISTRACTORS

Khi một service gọi HTTPS API của đối tác, việc kiểm tra certificate của server có mục đích chính nào?

- **A.** Xác minh danh tính server dựa trên certificate hợp lệ và hostname được yêu cầu. **← đáp án**
- **B.** Xác minh rằng mọi dữ liệu đối tác trả về đều đúng về nghiệp vụ.
- **C.** Xác minh rằng request của client đã được đối tác cấp quyền.
- **D.** Xác minh rằng API của đối tác không bao giờ gặp lỗi.

**Giải thích:** Kiểm tra certificate và hostname giúp xác thực server mà client kết nối tới. Certificate không đảm bảo tính đúng đắn nghiệp vụ của response, không thay thế việc đối tác cấp quyền cho client và không đảm bảo API luôn hoạt động.

> Validator tự giải ra: A · độ khó ước lượng `EASY` · ghi chú: Phương án cho rằng certificate chứng minh API không bao giờ gặp lỗi quá vô lý.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #82 ✅ VALIDATED

Một service cần dùng API key để gọi hệ thống đối tác trong production. Nơi lưu và cấp key nào phù hợp nhất?

- **A.** Secret manager với quyền truy cập giới hạn cho service cần dùng key. **← đáp án**
- **B.** Source code được commit vào repository chung của dự án.
- **C.** Log ứng dụng để mọi instance có thể đọc lại khi khởi động.
- **D.** Tệp cấu hình public được client tải về cùng ứng dụng.

**Giải thích:** Secret manager hỗ trợ quản lý secret và giới hạn quyền truy cập. Commit key vào repository làm tăng phạm vi lộ secret; log không phải nơi lưu secret an toàn; tệp cấu hình public khiến client có thể đọc key.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #83 ✅ VALIDATED

Một đối tác gửi webhook kèm HMAC được tính từ payload bằng shared secret. Bên nhận xác minh HMAC hợp lệ bằng secret đã thỏa thuận. Việc này chủ yếu giúp xác minh điều gì?

- **A.** Payload không bị sửa đổi và HMAC được tạo bởi bên biết shared secret. **← đáp án**
- **B.** Payload đã được mã hóa và không bên trung gian nào đọc được.
- **C.** Webhook chắc chắn chưa từng được gửi hoặc xử lý trước đó.
- **D.** Mọi giá trị nghiệp vụ trong payload đều chính xác.

**Giải thích:** HMAC hợp lệ hỗ trợ kiểm tra tính toàn vẹn và xác thực nguồn theo shared secret. HMAC không mã hóa payload. Chỉ xác minh HMAC không ngăn replay; cần thêm cơ chế như kiểm tra timestamp hoặc ID đã xử lý. HMAC cũng không chứng minh nội dung nghiệp vụ là đúng.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #95 ✅ VALIDATED

Một service tích hợp với API đối tác chỉ cần đọc danh sách sản phẩm. Khi cấp quyền cho service này, lựa chọn nào phù hợp với nguyên tắc least privilege?

- **A.** Chỉ cấp quyền đọc danh sách sản phẩm cần dùng. **← đáp án**
- **B.** Cấp quyền đọc và sửa toàn bộ sản phẩm để dự phòng.
- **C.** Cấp quyền quản trị toàn bộ tài khoản đối tác.
- **D.** Cấp mọi quyền hiện có nhưng chỉ sử dụng quyền đọc.

**Giải thích:** Least privilege yêu cầu chỉ cấp quyền cần thiết cho nhiệm vụ. Quyền sửa, quyền quản trị và mọi quyền hiện có đều vượt quá nhu cầu, kể cả khi service dự kiến chỉ dùng quyền đọc.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #96 ✅ VALIDATED

Hai service dùng mutual TLS (mTLS) để kết nối. Ngoài việc bảo vệ kết nối bằng TLS, mTLS cho phép server xác thực client bằng thông tin nào?

- **A.** Client certificate hợp lệ mà client trình bày trong quá trình bắt tay. **← đáp án**
- **B.** Tên host trong URL mà client gọi đến.
- **C.** Địa chỉ IP nguồn được ghi trong HTTP header do client gửi.
- **D.** Giá trị `Content-Type` của HTTP request.

**Giải thích:** Trong mTLS, server có thể xác thực danh tính client dựa trên client certificate và việc client chứng minh sở hữu private key tương ứng. Tên host trong URL xác định server được gọi; HTTP header do client gửi và `Content-Type` không xác thực được client.

> Validator tự giải ra: A · độ khó ước lượng `EASY`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


---

## Phần B — Tự luận


### B · Java · MEDIUM


#### #16 ✅ VALIDATED

Một ứng dụng lưu các mã sản phẩm vào `HashSet`. Hãy viết class bất biến `ProductKey` chứa một trường `String code` khác null. Hai `ProductKey` phải được coi là bằng nhau khi `code` bằng nhau theo `String.equals`. Viết constructor, `equals` và `hashCode` để `HashSet` không lưu hai key có cùng code.

**Đáp án mẫu:**

```java
import java.util.Objects;

public final class ProductKey {
    private final String code;

    public ProductKey(String code) {
        this.code = Objects.requireNonNull(code);
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) return true;
        if (!(other instanceof ProductKey)) return false;
        ProductKey that = (ProductKey) other;
        return code.equals(that.code);
    }

    @Override
    public int hashCode() {
        return code.hashCode();
    }
}
```

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Khai báo class và trường code bất biến; constructor từ chối code null. | 25 |
| Triển khai equals đúng cho cùng instance, đối tượng không cùng kiểu và hai code bằng nhau. | 40 |
| Triển khai hashCode nhất quán với equals, dựa trên code. | 35 |

**Giải thích:** Câu hỏi kiểm tra cách định nghĩa value equality và hợp đồng giữa `equals` và `hashCode`. Lỗi thường gặp là chỉ override một trong hai phương thức hoặc so sánh `String` bằng `==`.

> độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #17 ✅ VALIDATED

Hãy viết phương thức Java `int countNonBlankLines(Path path) throws IOException` đọc một file UTF-8 và trả về số dòng không rỗng sau khi loại bỏ whitespace ở hai đầu. Phương thức phải đóng tài nguyên đọc cả khi xảy ra lỗi và để `IOException` truyền cho bên gọi.

**Đáp án mẫu:**

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

static int countNonBlankLines(Path path) throws IOException {
    int count = 0;
    try (BufferedReader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
        String line;
        while ((line = reader.readLine()) != null) {
            if (!line.trim().isEmpty()) count++;
        }
    }
    return count;
}
```

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Mở file bằng reader với encoding UTF-8. | 20 |
| Đếm đúng các dòng không rỗng sau khi trim và trả về kết quả. | 35 |
| Đóng reader an toàn khi thành công hoặc có lỗi và để IOException truyền ra ngoài. | 45 |

**Giải thích:** Câu hỏi kiểm tra đọc file, xử lý dòng và quản lý tài nguyên. Lỗi thường gặp là không đóng reader khi có exception hoặc bắt lỗi rồi trả về một kết quả gây hiểu nhầm.

> độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #18 ✅ VALIDATED

Một bộ đếm số request được nhiều thread cùng sử dụng. Hãy viết class Java `RequestCounter` có `increment()` tăng bộ đếm một đơn vị và `getCount()` trả về giá trị hiện tại. Cả hai phương thức phải an toàn khi được gọi đồng thời; giá trị ban đầu là 0.

**Đáp án mẫu:**

```java
import java.util.concurrent.atomic.AtomicInteger;

public class RequestCounter {
    private final AtomicInteger count = new AtomicInteger(0);

    public void increment() {
        count.incrementAndGet();
    }

    public int getCount() {
        return count.get();
    }
}
```

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Khởi tạo bộ đếm bằng 0 và cung cấp hai phương thức với hành vi được yêu cầu. | 30 |
| Đảm bảo mỗi lần increment là một cập nhật nguyên tử, không làm mất lượt tăng khi có nhiều thread. | 40 |
| Đảm bảo getCount đọc giá trị theo cơ chế đồng bộ hoặc atomic phù hợp. | 30 |

**Giải thích:** Câu hỏi kiểm tra cập nhật trạng thái chia sẻ an toàn giữa các thread. Lỗi thường gặp là dùng `int` hoặc `volatile int` rồi tăng bằng `++`, vốn không phải phép cập nhật nguyên tử.

> độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #19 ✅ VALIDATED

Cho `List<Order> orders`, trong đó `Order` có các phương thức `String getStatus()` và `int getAmount()`. Hãy viết đoạn Java tạo `Map<String, Integer>` ánh xạ mỗi status sang tổng amount của các order có status đó. Giả sử status luôn khác null và tổng của mỗi nhóm nằm trong phạm vi `int`. Với danh sách rỗng, kết quả phải là map rỗng.

**Đáp án mẫu:**

```java
import java.util.HashMap;
import java.util.List;
import java.util.Map;

static Map<String, Integer> totalsByStatus(List<Order> orders) {
    Map<String, Integer> totals = new HashMap<>();
    for (Order order : orders) {
        totals.merge(order.getStatus(), order.getAmount(), Integer::sum);
    }
    return totals;
}
```

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Tạo map với key là status và value là tổng amount tương ứng. | 40 |
| Cộng dồn đúng khi có nhiều order cùng status và xử lý được các status khác nhau. | 40 |
| Trả về hoặc tạo map rỗng khi danh sách đầu vào rỗng; đoạn code Java hợp lệ với các giả định đã cho. | 20 |

**Giải thích:** Câu hỏi kiểm tra gom nhóm và cộng dồn dữ liệu bằng Java collections hoặc streams. Lỗi thường gặp là ghi đè tổng trước đó khi gặp order cùng status hoặc không xử lý danh sách rỗng.

> độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


### B · JavaScript · MEDIUM


#### #20 ✅ VALIDATED

Trong môi trường có `fetch`, hãy viết hàm `async loadProfiles(urls)` nhận một mảng URL. Hàm phải bắt đầu các request mà không chờ request trước hoàn tất, đọc JSON của từng response và trả về mảng kết quả theo thứ tự URL đầu vào. Nếu một request thất bại, response có `ok === false` hoặc đọc JSON thất bại, promise của hàm phải reject. Với mảng rỗng, kết quả là mảng rỗng.

**Đáp án mẫu:**

```javascript
async function loadProfiles(urls) {
  return Promise.all(urls.map(async (url) => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    return response.json();
  }));
}
```

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Bắt đầu các request mà không đợi request trước hoàn tất. | 25 |
| Đọc JSON và trả về mảng theo thứ tự URL đầu vào, kể cả khi mảng rỗng. | 30 |
| Kiểm tra response.ok và reject khi response không thành công. | 25 |
| Để lỗi fetch hoặc lỗi đọc JSON làm promise của hàm reject. | 20 |

**Giải thích:** Câu hỏi kiểm tra phối hợp các promise, giữ thứ tự kết quả và truyền lỗi trong luồng bất đồng bộ. Lỗi thường gặp là `await` tuần tự trong vòng lặp hoặc không kiểm tra `response.ok`, vì `fetch` không tự reject với mọi HTTP error.

> độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #36 ❌ REJECTED — RUBRIC_MISMATCH

Viết hàm JavaScript `sumByCategory(items)` nhận một mảng object, mỗi object có `category` là string và `amount` là number. Hàm trả về một `Map` ánh xạ mỗi category tới tổng amount tương ứng, theo thứ tự category xuất hiện lần đầu. Chuỗi category được so sánh phân biệt chữ hoa và chữ thường; mọi string, kể cả `"__proto__"`, đều hợp lệ. Không thay đổi mảng đầu vào.

**Đáp án mẫu:**

```javascript
function sumByCategory(items) {
  const totals = new Map();
  for (const { category, amount } of items) {
    totals.set(category, (totals.get(category) ?? 0) + amount);
  }
  return totals;
}
```

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Tạo và trả về Map có các category theo thứ tự xuất hiện lần đầu, bao gồm trường hợp mảng rỗng. | 3 |
| Cộng đúng amount cho từng category, so sánh key phân biệt chữ hoa và chữ thường và xử lý được các string như `"__proto__"`. | 5 |
| Không thay đổi mảng hoặc các object đầu vào. | 2 |

**Giải thích:** Câu hỏi kiểm tra cách dùng Map để nhóm và cộng dữ liệu. Lỗi thường gặp là ghi đè thay vì cộng dồn, dùng object thông thường mà không xử lý key đặc biệt, hoặc thay đổi dữ liệu đầu vào.

> độ khó ước lượng `MEDIUM` · ghi chú: Tiêu chí yêu cầu không thay đổi các object đầu vào, nhưng đề chỉ yêu cầu không thay đổi mảng đầu vào.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #37 ✅ VALIDATED

Trong môi trường JavaScript hỗ trợ `queueMicrotask`, đoạn code sau chạy trong một task. Hãy ghi thứ tự các dòng được in ra và giải thích ngắn gọn thứ tự đó.

```javascript
console.log('A');
setTimeout(() => console.log('E'), 0);
Promise.resolve().then(() => {
  console.log('B');
  Promise.resolve().then(() => console.log('D'));
});
queueMicrotask(() => console.log('C'));
```

**Đáp án mẫu:**

Thứ tự là `A`, `B`, `C`, `D`, `E`. `A` chạy đồng bộ. Sau khi task hiện tại kết thúc, các microtask chạy trước callback timer: `B` đã được xếp trước `C`. Khi `B` chạy, nó thêm `D` vào sau `C`, nên `C` chạy trước `D`. Cuối cùng callback của timer in `E`.

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Ghi đúng thứ tự `A`, `B`, `C`, `D`, `E`. | 4 |
| Giải thích `A` chạy đồng bộ và các microtask được xử lý trước callback timer. | 3 |
| Giải thích `D` được thêm sau `C` vào hàng đợi microtask nên chạy sau `C`. | 3 |

**Giải thích:** Câu hỏi kiểm tra thứ tự thực thi code đồng bộ, microtask và callback của timer. Lỗi thường gặp là cho rằng timer với độ trễ 0 chạy ngay, hoặc microtask mới được thêm sẽ chạy trước các microtask đã chờ.

> độ khó ước lượng `HARD` · ghi chú: Câu hỏi khó hơn nhãn MEDIUM vì cần phân tích thứ tự các microtask lồng nhau và callback timer.

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>


#### #38 ✅ VALIDATED

Viết hàm `setEmailEnabled(user, enabled)` trả về một object user mới với `preferences.emailEnabled` được đặt bằng giá trị boolean `enabled`. `user.preferences` có thể không tồn tại; nếu tồn tại thì là một object. Giữ lại các thuộc tính khác của user và preferences, và không thay đổi các object đầu vào. Ví dụ, với `enabled` là `false`, kết quả phải lưu `false`.

**Đáp án mẫu:**

```javascript
function setEmailEnabled(user, enabled) {
  return {
    ...user,
    preferences: {
      ...user.preferences,
      emailEnabled: enabled
    }
  };
}
```
Object ngoài và object preferences đều được tạo mới; các thuộc tính khác được giữ lại bằng spread.

**Rubric:**

| Tiêu chí | Điểm |
|---|---|
| Trả về user mới với `preferences.emailEnabled` đúng bằng `enabled`, kể cả khi giá trị là `false`. | 4 |
| Giữ các thuộc tính khác của user và preferences, đồng thời xử lý được trường hợp preferences không tồn tại. | 4 |
| Không thay đổi user hoặc preferences đầu vào. | 2 |

**Giải thích:** Câu hỏi kiểm tra cập nhật object lồng nhau mà không mutate dữ liệu và xử lý giá trị boolean `false`. Lỗi thường gặp là chỉ sao chép object ngoài, làm mất các preferences khác hoặc dùng giá trị mặc định khiến `false` bị thay thế.

> độ khó ước lượng `MEDIUM`

<sub>sinh bởi `gpt-6.1-terra` / `test_generator/v2` · kiểm bởi `gpt-6.1-terra` / `validator/v1`</sub>

