import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";

type Principle = {
  number: string; name: string; idea: string; recognize: string;
  example: string; caution: string; search: string;
  related: { id: string; reason: string }[];
};

const principles: Principle[] = [
  {
    number:"01", name:"Nguyên lý Dirichlet",
    idea:"Nếu phân chia nhiều đối tượng vào ít nhóm hơn số đối tượng thì phải có ít nhất một nhóm chứa từ hai đối tượng trở lên.",
    recognize:"Dùng khi cần chứng minh sự tồn tại: có hai số cùng tính chất, hai điểm gần nhau hoặc một nhóm có số phần tử đủ lớn.",
    example:"Chọn 13 số nguyên bất kỳ. Chia các số theo 12 số dư khi chia cho 12. Theo Dirichlet, có ít nhất hai số cùng số dư; hiệu của chúng chia hết cho 12.",
    caution:"Phải xác định rõ đối tượng được xếp và các ngăn; đếm chính xác số đối tượng và số ngăn.",
    search:"Dirichlet",
    related:[
      {id:"20b4142f-394d-4789-bf78-cb94d17ad984",reason:"Đồng dư và tìm hai phần tử có hiệu bình phương chia hết."},
      {id:"a20501f1-2ba6-4eff-b6d7-711ba2178132",reason:"Điền số trên bảng ô vuông, khống chế độ dao động rồi dùng Dirichlet."},
      {id:"3365d0b7-dc4a-4a85-bc9a-fca0ec90f296",reason:"Chia lớp dư bình phương modulo 51."},
      {id:"b7e60b31-cad3-451a-8c83-73b1d2b9f903",reason:"Chia hình vuông thành các miền nhỏ để tìm tam giác có diện tích phù hợp."}
    ]
  },
  {
    number:"02", name:"Nguyên lý chẵn lẻ",
    idea:"Mỗi số nguyên hoặc chẵn hoặc lẻ; tổng, hiệu và tích tuân theo các quy tắc chẵn lẻ.",
    recognize:"Dùng khi đề bài liên quan đến số nguyên, phép biến đổi, bàn cờ, đường đi hoặc khả năng đạt tới một trạng thái.",
    example:"Tổng của một số chẵn các số lẻ là số chẵn; tổng của một số lẻ các số lẻ là số lẻ. Có thể dùng để loại trừ khả năng không phù hợp.",
    caution:"Theo dõi tính chẵn lẻ của đúng đại lượng đang xét sau mỗi bước biến đổi.",
    search:"chẵn lẻ",
    related:[
      {id:"fbba526f-886e-4e8d-a506-7d68760805bc",reason:"Mỗi bước thay hai số bằng hiệu tuyệt đối; tính chẵn lẻ được bảo toàn."},
      {id:"66b76d3f-0442-41de-b06b-e73b1dbdb5be",reason:"Chọn hai số sao cho tổng là số chẵn, xét hai lớp chẵn và lẻ."},
      {id:"86d0d3b2-5588-47c8-ba94-9a963c4183d7",reason:"Chia 365 ngày thành hai lớp chẵn và lẻ trong bài toán tiết kiệm."}
    ]
  },
  {
    number:"03", name:"Nguyên lý bất biến",
    idea:"Trong một quá trình biến đổi, tìm một đại lượng luôn giữ nguyên giá trị hoặc giữ nguyên một tính chất.",
    recognize:"Dùng trong bài toán thực hiện liên tiếp các thao tác, trò chơi, biến đổi số hoặc cấu hình.",
    example:"Nếu mỗi thao tác chỉ làm tổng các số tăng hoặc giảm một số chẵn thì tính chẵn lẻ của tổng không đổi. Trạng thái cuối phải cùng tính chẵn lẻ với trạng thái đầu.",
    caution:"Phải chứng minh đại lượng không đổi qua mọi thao tác hợp lệ, không chỉ kiểm tra một vài bước.",
    search:"bất biến",
    related:[
      {id:"4bd521c2-956d-4700-a099-79d1a198cfc5",reason:"Thay hai số trên bảng bằng một phân thức; tìm đại lượng bất biến."},
      {id:"adadf86d-1dbd-4284-bd63-64c3693baf6c",reason:"Bảng bóng đèn đổi màu theo thao tác; xét bất biến modulo 3."},
      {id:"6daf00b4-48a5-4094-b057-ab48c8ca2813",reason:"Bài toán tô ô theo quy tắc lan truyền, kết hợp bất biến và thứ tự."}
    ]
  },
  {
    number:"04", name:"Nguyên lý cực hạn",
    idea:"Chọn một đối tượng lớn nhất hoặc nhỏ nhất trong một tập hữu hạn để khai thác tính chất đặc biệt của nó.",
    recognize:"Dùng khi có tập đối tượng hữu hạn, quan hệ thứ tự, khoảng cách, độ dài hoặc số lượng cần so sánh.",
    example:"Trong một tập hữu hạn các đối tượng, chọn đối tượng có giá trị lớn nhất hoặc nhỏ nhất; khai thác tính chất của đối tượng được chọn để suy ra kết luận.",
    caution:"Cần chỉ ra tập đang xét hữu hạn để giá trị lớn nhất hoặc nhỏ nhất tồn tại.",
    search:"cực hạn",
    related:[
      {id:"20b4142f-394d-4789-bf78-cb94d17ad984",reason:"Tìm số phần tử lớn nhất của một tập số nguyên thỏa điều kiện."},
      {id:"6daf00b4-48a5-4094-b057-ab48c8ca2813",reason:"Tìm số ô ban đầu nhỏ nhất bảo đảm một tính chất với mọi cách ghi số."},
      {id:"a8eb9f45-d748-4e8d-95e2-4efbf70f3e13",reason:"Chặn số đội trong bài toán thi đấu vòng tròn."}
    ]
  },
  {
    number:"05", name:"Nguyên lý quy nạp toán học",
    idea:"Chứng minh trường hợp đầu và bước suy luận từ n sang n+1 để kết luận mệnh đề đúng với mọi số tự nhiên trong phạm vi xác định.",
    recognize:"Thường dùng với đẳng thức, bất đẳng thức, tính chia hết hoặc công thức phụ thuộc số tự nhiên n.",
    example:"(1) Chứng minh P(1). (2) Giả sử P(k) đúng và từ đó chứng minh P(k+1). Khi đó P(n) đúng với mọi n thuộc phạm vi đã nêu.",
    caution:"Không bỏ qua bước giả sử quy nạp hoặc bước chứng minh P(k+1); phải nêu rõ miền giá trị của n.",
    search:"quy nạp",
    related:[]
  },
  {
    number:"06", name:"Nguyên lý phản chứng",
    idea:"Muốn chứng minh một kết luận, giả sử kết luận đó sai rồi suy luận để dẫn đến điều mâu thuẫn.",
    recognize:"Hữu ích khi kết luận mang tính phủ định, tính duy nhất, tính vô nghiệm hoặc khó chứng minh trực tiếp.",
    example:"Muốn chứng minh không tồn tại số nguyên thỏa mãn điều kiện, giả sử có một số như vậy rồi biến đổi để suy ra một số vừa chẵn vừa lẻ.",
    caution:"Mâu thuẫn phải thực sự trái với giả thiết, định lý đã biết hoặc một kết quả chắc chắn đúng.",
    search:"phản chứng",
    related:[]
  },
  {
    number:"07", name:"Nguyên lý phân loại trường hợp",
    idea:"Chia tất cả khả năng có thể xảy ra thành các trường hợp bao quát và không chồng lặp, rồi xử lý từng trường hợp.",
    recognize:"Dùng khi đối tượng có hữu hạn khả năng như chẵn/lẻ, dấu của biểu thức, vị trí tương đối hoặc số dư.",
    example:"Với số nguyên n, xét hai trường hợp n chẵn và n lẻ. Hai trường hợp này bao quát mọi số nguyên và không xảy ra đồng thời.",
    caution:"Các trường hợp phải bao quát toàn bộ khả năng, không bỏ sót trường hợp biên.",
    search:"xét trường hợp",
    related:[
      {id:"20b4142f-394d-4789-bf78-cb94d17ad984",reason:"Lời giải chia trường hợp theo các giá trị có thể của biến phụ."}
    ]
  },
  {
    number:"08", name:"Nguyên lý đếm",
    idea:"Đếm cùng một tập hợp theo hai cách khác nhau để thiết lập đẳng thức hoặc bất đẳng thức về số lượng.",
    recognize:"Dùng trong bài toán tổ hợp, đếm cặp, đếm số lần xuất hiện hoặc so sánh số lượng.",
    example:"Đếm số cặp gồm một phần tử thuộc A và một phần tử thuộc B: có thể đếm theo phần tử của A hoặc theo phần tử của B; hai cách phải cho cùng kết quả.",
    caution:"Xác định rõ đối tượng được đếm và bảo đảm mỗi đối tượng được tính đúng số lần.",
    search:"đếm tổ hợp",
    related:[
      {id:"7e01050f-8a14-41e6-b490-9fe77b8c610b",reason:"Đếm số tự nhiên có hai chữ số và các số thỏa điều kiện chia dư."},
      {id:"4d095927-e115-4d45-94d1-3b3344069af0",reason:"Đếm các tổ hợp ba thẻ thỏa mãn một quan hệ tổng."},
      {id:"00eb0678-2231-4002-ace9-763cc09d2500",reason:"Đếm các số chính phương có dạng tích hai số tự nhiên liên tiếp."}
    ]
  }
];

type Question = {
  id: string; business_code: string; original_statement: string | null;
  normalized_statement: string | null; topic: string | null;
  problem_type: string | null; publication_status: string;
};

export default async function PrinciplesPage() {
  const supabase = await createSupabaseServerClient();
  const ids = [...new Set(principles.flatMap(item => item.related.map(link => link.id)))];
  const { data } = await supabase.from("questions")
    .select("id,business_code,original_statement,normalized_statement,topic,problem_type,publication_status")
    .in("id", ids);
  const questionById = new Map(((data ?? []) as Question[]).map(question => [question.id, question]));

  return <main>
    <div className="page-intro"><p className="eyebrow">Kho đề · Nền tảng tư duy</p><h1>Nguyên lý toán học</h1>
      <p>Học nguyên lý, nhận diện dấu hiệu và chuyển ngay sang bài tập thực tế trong Kho đề. Các bài được liên kết theo nội dung và phương pháp đã ghi nhận trong dữ liệu.</p></div>
    <div className="principles-note"><strong>Cách học mục này</strong><p>Đọc ý tưởng trước, tự nhận diện dấu hiệu trong đề bài, sau đó mở bài tập và tự giải. Nhãn “Bài liên quan” thể hiện mối liên hệ về kiến thức hoặc phương pháp; không có nghĩa bài chỉ có duy nhất một cách giải.</p></div>
    <div className="principles-list">{principles.map(item => {
      const related = item.related.map(link => ({...link, question: questionById.get(link.id)}))
        .filter((link): link is typeof link & {question: Question} => !!link.question);
      return <article className="principle-card" id={`principle-${item.number}`} key={item.number}>
        <span className="result-code">NGUYÊN LÝ {item.number}</span><h2>{item.name}</h2>
        <div className="principle-field"><strong>Ý tưởng cốt lõi</strong><p>{item.idea}</p></div>
        <div className="principle-field"><strong>Dấu hiệu nhận biết</strong><p>{item.recognize}</p></div>
        <div className="principle-example"><strong>Ví dụ minh họa</strong><p>{item.example}</p></div>
        <div className="principle-caution"><strong>Lưu ý</strong><p>{item.caution}</p></div>
        <section className="principle-related" aria-label={`Bài tập liên quan: ${item.name}`}>
          <div className="principle-related-heading"><strong>Bài tập vận dụng trong Kho đề</strong><span>{related.length} bài</span></div>
          {related.length ? <ul className="principle-question-list">{related.map(({question,reason}) => {
            const statement = question.normalized_statement || question.original_statement || "Chưa có nội dung đề.";
            return <li key={question.id}>
              <div className="principle-question-meta"><strong>{question.business_code}</strong><span>{question.publication_status === "PUBLISHED" ? "Đã công bố" : "Bản ghi tham khảo"}</span></div>
              <p className="principle-question-statement"><MathText content={statement.length > 240 ? statement.slice(0,237) + "…" : statement}/></p>
              <p className="principle-question-reason">{reason}</p>
              <Link className="solve-card-link" href={`/solve/${question.id}`}>Mở bài và luyện giải →</Link>
            </li>;
          })}</ul> : <div className="principle-no-questions"><p>Kho đề hiện chưa có bài được gắn nhãn đủ rõ cho nguyên lý này. Không tự gán bài chỉ vì đề có từ khóa gần giống.</p><Link href={`/search?q=${encodeURIComponent(item.search)}`}>Tra cứu thêm trong Kho đề →</Link></div>}
        </section>
      </article>;
    })}</div>
    <p className="back-link"><Link href="/">← Trở về trang chủ</Link></p>
  </main>;
}
