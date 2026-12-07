import { ChangeDetectorRef, Component, OnInit } from "@angular/core";
import { FormBuilder } from "@angular/forms";
import { StudentModelComponent } from "src/app/pages/_layout/components/student-management/student-model/student-model.component";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { ActivatedRoute } from "@angular/router";
import { DeleteModelComponent } from "../shared/delete-model/delete-model.component";
import { StudentService } from "./services/student.service";
import { environment } from "src/environments/environment";
import { ToastrService } from "ngx-toastr";
import { districts } from "src/config/districts.config";
import { Debounce } from 'lodash-decorators';
@Component({
  selector: "app-student-management",
  templateUrl: "./student-management.component.html",
  styleUrls: ["./student-management.component.scss"],
})
export class StudentManagementComponent implements OnInit {
  studentObj: any;
  p: number = 1;
  downloading = false;
  alYears = [2025, 2026, 2027, 2028, 2029, 2030];

  displayedColumns: string[] = [
    "id",
    "name",
    "nic",
    "phone",
    "created_at",
    "status",
    "is_phone_verified",
    "otp",
    "action",
  ];
  dataSource: any;
  pagination_item_counts = environment.pagination_item_counts;
  pagination_data = environment.pagination_data;

  districts = districts;
  searchArray: any = {};

  constructor(
    private modalService: NgbModal,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private studentService: StudentService,
    private cdr: ChangeDetectorRef,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.getData(this.pagination_data.limit, 0);
  }

  @Debounce(1000)
  search(key: string, value: any) {
    this.searchArray[key] = value;
    this.getData(
      this.pagination_data.limit,
      this.pagination_data.pageIndex * this.pagination_data.limit
    );
  }

  clearFilter() {
    this.searchArray = {};
    this.getData(this.pagination_data.limit, 0);
  }

  getData(limit: number, skip: number) {
    this.studentService.getAllStudent(this.searchArray, limit, skip).subscribe(
      (list: any) => {
        this.studentObj = list.data.results;
        this.pagination_data.total = list.data.pagination.total;
        this.dataSource = this.studentObj;

        this.cdr.markForCheck();
      },
      (error) => {
        // this.toastr.warning("Something went wrong.", "Error!");
        console.log(error); // The error is here
      }
    );
  }

  downloadCsv() {
    if (this.downloading) {
      return;
    }
    this.downloading = true;
    // Use total (or a large fallback). limit:0 becomes LIMIT 0,0 on the
    // current API and returns no rows; skip must stay 0 for offset 0.
    const exportLimit = Math.max(
      Number(this.pagination_data.total) || 0,
      100000
    );
    this.studentService.getAllStudent(this.searchArray, exportLimit, 0).subscribe(
      (list: any) => {
        const rows = (list && list.data && list.data.results) || [];
        if (!rows.length) {
          this.toastr.warning("No students found for the selected filters.", "Download");
          this.downloading = false;
          this.cdr.markForCheck();
          return;
        }

        const headers = [
          "id",
          "fname",
          "lname",
          "nic",
          "phone",
          "email",
          "class_grade",
          "class_type",
          "school",
          "district",
          "status",
          "registered_date",
        ];
        const csvLines = [headers.join(",")];
        rows.forEach((row: any) => {
          const line = headers
            .map((key) => this.escapeCsvValue(row[key]))
            .join(",");
          csvLines.push(line);
        });

        const blob = new Blob([csvLines.join("\n")], {
          type: "text/csv;charset=utf-8;",
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        const yearSuffix = this.searchArray.al_year
          ? `_al_${this.searchArray.al_year}`
          : "";
        link.href = url;
        link.download = `students${yearSuffix}_${new Date()
          .toISOString()
          .slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        this.toastr.success(`${rows.length} students downloaded.`, "Download");
        this.downloading = false;
        this.cdr.markForCheck();
      },
      (error) => {
        console.log(error);
        this.toastr.error("Failed to download student list.", "Error!");
        this.downloading = false;
        this.cdr.markForCheck();
      }
    );
  }

  private escapeCsvValue(value: any): string {
    if (value === null || value === undefined) {
      return "";
    }
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  addNewStudent() {
    const modalRef = this.modalService.open(StudentModelComponent, {
      size: "lg",
    });
    // modalRef.componentInstance.id = id;
    modalRef.result.then(
      () => this.getData(this.pagination_data.limit, 0),
      () => {}
    );
    // this.edit(1);
  }

  delete(id: any, name: string) {
    console.log("delete");
    const modalRef = this.modalService.open(DeleteModelComponent, {
      size: "lg",
    });
    modalRef.componentInstance.id = id;
    modalRef.componentInstance.type = "Student";
    modalRef.componentInstance.value = name;

    modalRef.result.then(
      () =>
        this.getData(
          this.pagination_data.limit,
          this.pagination_data.pageIndex
        ),
      // this.customerService.fetch(),
      () => {}
    );
  }

  pageEvent(event: any) {
    this.pagination_data.limit = event.pageSize;
    this.pagination_data.pageIndex = event.pageIndex;
    this.getData(event.pageSize, event.pageIndex);
  }
}
