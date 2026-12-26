import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { LessonService } from '../../lessons/services/lesson.service';
import { SubjectService } from '../../subject-management/services/subject.service';
import { CouponService } from '../services/coupon.service';

/** One form for a new coupon and for changing an existing one. */
@Component({
  selector: 'app-edit-coupon',
  templateUrl: './edit-coupon.component.html',
  styleUrls: ['./edit-coupon.component.scss'],
})
export class EditCouponComponent implements OnInit {
  id = this.route.snapshot.params.id;
  coupon: any;
  submitting = false;

  // What can be chosen when a coupon is only for some lessons or classes.
  choices = [
    { key: 'lesson_ids', label: 'Lessons', items: [], filter: '', failed: false },
    { key: 'class_ids', label: 'Classes', items: [], filter: '', failed: false },
  ];

  formGroup: FormGroup = this.fb.group({
    code: ['', this.id ? [] : [Validators.required, Validators.pattern(/^\s*[A-Za-z0-9_-]{3,30}\s*$/)]],
    description: [''],
    discount_type: ['percent', Validators.required],
    discount_value: ['', [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
    starts_on: [''],
    ends_on: [''],
    total_limit: ['', [Validators.min(1), Validators.pattern(/^\d+$/)]],
    per_student_limit: [1, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
    scope: ['all', Validators.required],
    lesson_ids: [[]],
    class_ids: [[]],
    student_phone: [''],
    status: ['active', Validators.required],
  });

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private couponService: CouponService,
    private lessonService: LessonService,
    private subjectService: SubjectService,
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.load(0, this.lessonService.getAllLessons({ status: 'active' }, 1000, 0), 'name');
    this.load(1, this.subjectService.getAllSubject({}, 1000, 0), 'name_en');
    if (this.id) {
      this.couponService.getCouponById(this.id).subscribe(
        (res: any) => this.show(res.data),
        (err) => this.fail(err)
      );
    }
  }

  private load(index: number, request: any, nameKey: string) {
    request.subscribe(
      (res: any) => {
        this.choices[index].items = res.data.results.map((item) => ({ id: item.id, name: item[nameKey] }));
        this.cdr.markForCheck();
      },
      () => {
        this.choices[index].failed = true;
        this.cdr.markForCheck();
      }
    );
  }

  private show(coupon: any) {
    this.coupon = coupon;
    this.formGroup.patchValue({ ...coupon, student_phone: coupon.student ? coupon.student.phone : '' });
    this.cdr.markForCheck();
  }

  private fail(err: any) {
    this.submitting = false;
    this.toastr.error((err.error && err.error.message) || 'Something went wrong. Please try again.', 'Error');
    this.cdr.markForCheck();
  }

  matching(choice: any) {
    const text = choice.filter.trim().toLowerCase();
    return choice.items.filter((item) => !text || String(item.name).toLowerCase().includes(text));
  }

  isChosen(key: string, id: number): boolean {
    return this.formGroup.value[key].includes(id);
  }

  toggle(key: string, id: number) {
    const chosen: number[] = this.formGroup.value[key];
    this.formGroup.patchValue({ [key]: chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id] });
  }

  save() {
    this.submitting = true;
    const data = this.formGroup.value;
    const request: any = this.id
      ? this.couponService.updateCouponDetails(data, this.id)
      : this.couponService.saveCouponDetails(data);
    request.subscribe(
      (res: any) => {
        this.submitting = false;
        this.toastr.success(res.message, 'Success');
        if (this.id) {
          this.show(res.data);
        } else {
          this.router.navigate(['/coupon']);
        }
      },
      (err) => this.fail(err)
    );
  }

  isInvalid(name: string): boolean {
    const control = this.formGroup.controls[name];
    return control.invalid && (control.dirty || control.touched);
  }
}
